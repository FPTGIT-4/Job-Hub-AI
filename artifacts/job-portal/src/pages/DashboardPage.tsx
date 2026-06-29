import { useLocation } from "wouter";
import { Briefcase, Bookmark, ClipboardList, Clock, Globe, Zap, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { useGetUserDashboard } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import JobCard from "@/components/JobCard";
import { getAuthHeaders } from "@/lib/api";

const statusColors: Record<string, string> = {
  bookmarked: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  applied: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  interview: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  rejected: "bg-red-500/20 text-red-300 border-red-500/30",
  offer: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  accepted: "bg-green-500/20 text-green-300 border-green-500/30",
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data, isLoading } = useGetUserDashboard({
    query: { queryKey: ["dashboard"], enabled: !!user },
    request: { headers: getAuthHeaders() },
  } as Parameters<typeof useGetUserDashboard>[0]);

  if (!user) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground mb-4">Please log in to see your dashboard</p>
        <Button onClick={() => setLocation("/login")}>Login</Button>
      </div>
    );
  }

  const stats = [
    { label: "New Jobs Today", value: data?.newJobsToday ?? 0, icon: Zap, color: "text-primary" },
    { label: "Remote Jobs", value: data?.remoteJobs ?? 0, icon: Globe, color: "text-emerald-400" },
    { label: "Bookmarked", value: data?.bookmarkedCount ?? 0, icon: Bookmark, color: "text-blue-400" },
    { label: "Applied", value: data?.appliedCount ?? 0, icon: ClipboardList, color: "text-amber-400" },
    { label: "Interviews", value: data?.interviewCount ?? 0, icon: Clock, color: "text-purple-400" },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-3xl font-bold">{getGreeting()}, {user.name.split(" ")[0]}</h1>
        <p className="text-muted-foreground mt-1">Here's your personalized job dashboard</p>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {stats.map(({ label, value, icon: Icon, color }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="bg-card border border-border rounded-xl p-4 text-center"
          >
            <Icon className={`w-5 h-5 mx-auto mb-2 ${color}`} />
            <div className="text-2xl font-bold">{isLoading ? "—" : value}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
          </motion.div>
        ))}
      </div>

      {/* Pipeline summary */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Application Pipeline</h2>
          <Button variant="ghost" size="sm" onClick={() => setLocation("/tracker")}>
            View tracker <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
        <div className="flex gap-2 flex-wrap">
          {[
            { label: "Bookmarked", count: data?.bookmarkedCount ?? 0, key: "bookmarked" },
            { label: "Applied", count: data?.appliedCount ?? 0, key: "applied" },
            { label: "Interview", count: data?.interviewCount ?? 0, key: "interview" },
          ].map(({ label, count, key }) => (
            <div key={key} className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm ${statusColors[key]}`}>
              <span className="font-bold text-base">{count}</span>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Matching jobs */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Jobs Matching Your Skills</h2>
          <Button variant="ghost" size="sm" onClick={() => setLocation("/jobs")}>
            Browse all <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 bg-card rounded-xl animate-pulse border border-border" />)}</div>
        ) : (data?.matchingJobs ?? []).length === 0 ? (
          <div className="text-center py-8 text-muted-foreground bg-card rounded-xl border border-border">
            <p className="text-sm">Add preferred skills in your profile to see matching jobs</p>
            <Button variant="ghost" size="sm" className="mt-2" onClick={() => setLocation("/profile")}>Update Profile</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {(data?.matchingJobs ?? []).map((job, i) => <JobCard key={job.id} job={job as Parameters<typeof JobCard>[0]["job"]} index={i} />)}
          </div>
        )}
      </div>

      {/* Recent activity */}
      {(data?.recentActivity ?? []).length > 0 && (
        <div>
          <h2 className="font-semibold mb-4">Recent Activity</h2>
          <div className="space-y-2">
            {(data?.recentActivity ?? []).map((item) => (
              <div key={item.id} className="flex items-center gap-3 bg-card border border-border rounded-lg px-4 py-3">
                <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColors[item.status] ?? "bg-muted text-muted-foreground border-border"}`}>
                  {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                </span>
                <span className="text-sm flex-1 truncate">{(item as typeof item & { job?: { title?: string } }).job?.title ?? "Job"}</span>
                <span className="text-xs text-muted-foreground">{new Date(item.updatedAt).toLocaleDateString("en-IN")}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
