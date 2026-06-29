import { useLocation } from "wouter";
import {
  Briefcase, Bookmark, ClipboardList, Clock, Globe, Zap, ArrowRight,
  Star, TrendingUp, Loader2, RefreshCw, CheckCircle2, XCircle,
  BarChart2, Inbox, Award
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { useGetUserDashboard } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import JobCard from "@/components/JobCard";
import { getAuthHeaders } from "@/lib/api";
import { useState } from "react";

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

function StatCard({
  label, value, icon: Icon, color, onClick, delay = 0
}: {
  label: string;
  value: number | string;
  icon: React.ElementType;
  color: string;
  onClick?: () => void;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={`bg-card border border-border rounded-xl p-4 text-center ${onClick ? "cursor-pointer hover:border-primary/40 transition-colors" : ""}`}
      onClick={onClick}
    >
      <Icon className={`w-5 h-5 mx-auto mb-2 ${color}`} />
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5 leading-tight">{label}</div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [isImporting, setIsImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const { data, isLoading, refetch } = useGetUserDashboard({
    query: { queryKey: ["dashboard"], enabled: !!user },
    request: { headers: getAuthHeaders() },
  } as Parameters<typeof useGetUserDashboard>[0]);

  const triggerImport = async () => {
    setIsImporting(true);
    setImportMsg(null);
    try {
      const res = await fetch("/api/admin/import", { method: "POST" });
      const j = await res.json() as { message?: string };
      setImportMsg(j.message ?? "Import started");
      // Refetch dashboard stats after 8s
      setTimeout(() => { void refetch(); }, 8000);
    } catch {
      setImportMsg("Failed to start import");
    } finally {
      setIsImporting(false);
    }
  };

  if (!user) {
    return (
      <div className="text-center py-20">
        <Inbox className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <p className="text-muted-foreground mb-4">Please log in to see your personal dashboard</p>
        <Button onClick={() => setLocation("/login")}>Login</Button>
      </div>
    );
  }

  // Job discovery stats
  const jobStats = [
    { label: "New Today", value: data?.newJobsToday ?? 0, icon: Zap, color: "text-primary", onClick: () => setLocation("/jobs?dateRange=today") },
    { label: "This Week", value: data?.newJobsThisWeek ?? 0, icon: TrendingUp, color: "text-blue-400", onClick: () => setLocation("/jobs?dateRange=week") },
    { label: "Remote", value: data?.remoteJobs ?? 0, icon: Globe, color: "text-emerald-400", onClick: () => setLocation("/jobs?remote=true") },
    { label: "Internships", value: data?.internships ?? 0, icon: Award, color: "text-teal-400", onClick: () => setLocation("/jobs?type=internship") },
    { label: "90%+ Match", value: data?.strongMatches ?? 0, icon: Star, color: "text-amber-400", onClick: () => setLocation("/jobs?minScore=90&sort=score") },
    { label: "Good Match", value: data?.goodMatches ?? 0, icon: BarChart2, color: "text-violet-400", onClick: () => setLocation("/jobs?minScore=70&sort=score") },
  ];

  // Tracker pipeline stats
  const pipeline = [
    { label: "Saved", count: data?.bookmarkedCount ?? 0, key: "bookmarked" },
    { label: "Applied", count: data?.appliedCount ?? 0, key: "applied" },
    { label: "Interview", count: data?.interviewCount ?? 0, key: "interview" },
    { label: "Offer", count: data?.offerCount ?? 0, key: "offer" },
    { label: "Accepted", count: data?.acceptedCount ?? 0, key: "accepted" },
    { label: "Rejected", count: data?.rejectedCount ?? 0, key: "rejected" },
  ];

  const bestMatches = (data as typeof data & { bestMatches?: Parameters<typeof JobCard>[0]["job"][] })?.bestMatches ?? [];
  const newTodayJobs = (data as typeof data & { newTodayJobs?: Parameters<typeof JobCard>[0]["job"][] })?.newTodayJobs ?? [];

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      {/* Greeting */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">
            {getGreeting()}, {user.name.split(" ")[0]} 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Your personal Python &amp; Django job hunt assistant
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={triggerImport}
          disabled={isImporting}
          className="gap-2 mt-1"
        >
          {isImporting ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
          Sync Jobs
        </Button>
      </motion.div>

      {importMsg && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 border border-primary/20 text-sm text-primary"
        >
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          {importMsg} — new jobs will appear shortly.
        </motion.div>
      )}

      {/* Job discovery stats */}
      <div>
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">Job Discovery</h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {jobStats.map((s, i) => (
            <StatCard key={s.label} {...s} delay={i * 0.05} />
          ))}
        </div>
      </div>

      {/* Best Matches (70%+) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-400" />
              Best Matches For You
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">Jobs scored 70%+ against your Python/Django profile</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setLocation("/jobs?minScore=70&sort=score")}>
            View all <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 bg-card rounded-xl animate-pulse border border-border" />)}</div>
        ) : bestMatches.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground bg-card rounded-xl border border-border">
            <Star className="w-8 h-8 mx-auto mb-3 text-muted-foreground/40" />
            <p className="text-sm font-medium">No high-match jobs yet</p>
            <p className="text-xs mt-1">Click "Sync Jobs" above to import fresh listings</p>
          </div>
        ) : (
          <div className="space-y-3">
            {bestMatches.map((job, i) => <JobCard key={job.id} job={job} index={i} showMatchScore />)}
          </div>
        )}
      </div>

      {/* New Jobs Today */}
      {(newTodayJobs.length > 0 || !isLoading) && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-semibold flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary" />
                New Jobs Today
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">Posted in the last 24 hours</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setLocation("/jobs?dateRange=today")}>
              View all <ArrowRight className="w-3 h-3 ml-1" />
            </Button>
          </div>
          {isLoading ? (
            <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-24 bg-card rounded-xl animate-pulse border border-border" />)}</div>
          ) : newTodayJobs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground bg-card rounded-xl border border-border text-sm">
              No new jobs in the last 24 hours — sync to check for updates
            </div>
          ) : (
            <div className="space-y-3">
              {newTodayJobs.map((job, i) => <JobCard key={job.id} job={job} index={i} showMatchScore />)}
            </div>
          )}
        </div>
      )}

      {/* Application Pipeline */}
      <div className="bg-card border border-border rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-muted-foreground" />
            Application Pipeline
          </h2>
          <Button variant="ghost" size="sm" onClick={() => setLocation("/tracker")}>
            Open tracker <ArrowRight className="w-3 h-3 ml-1" />
          </Button>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {pipeline.map(({ label, count, key }) => (
            <div
              key={key}
              className={`flex flex-col items-center gap-1 px-3 py-3 rounded-lg border text-sm cursor-pointer hover:opacity-90 transition-opacity ${statusColors[key] ?? "bg-muted text-muted-foreground border-border"}`}
              onClick={() => setLocation("/tracker")}
            >
              <span className="font-bold text-xl leading-none">{count}</span>
              <span className="text-xs leading-none">{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      {(data?.recentActivity ?? []).length > 0 && (
        <div>
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-muted-foreground" />
            Recent Activity
          </h2>
          <div className="space-y-2">
            {(data?.recentActivity ?? []).map((item) => {
              const jobItem = item as typeof item & { job?: { title?: string; companyName?: string } };
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex items-center gap-3 bg-card border border-border rounded-lg px-4 py-3"
                >
                  <span className={`text-xs px-2 py-0.5 rounded-full border whitespace-nowrap ${statusColors[item.status] ?? "bg-muted text-muted-foreground border-border"}`}>
                    {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                  </span>
                  <span className="text-sm flex-1 truncate">
                    {jobItem.job?.title ?? "Job"}
                    {jobItem.job?.companyName && <span className="text-muted-foreground"> · {jobItem.job.companyName}</span>}
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">{new Date(item.updatedAt).toLocaleDateString("en-IN")}</span>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick links */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Browse All Jobs", icon: Briefcase, path: "/jobs", color: "text-primary" },
          { label: "Remote Only", icon: Globe, path: "/jobs?remote=true", color: "text-emerald-400" },
          { label: "Internships", icon: Award, path: "/jobs?type=internship", color: "text-teal-400" },
          { label: "Saved Jobs", icon: Bookmark, path: "/tracker", color: "text-blue-400" },
        ].map(({ label, icon: Icon, path, color }) => (
          <button
            key={label}
            onClick={() => setLocation(path)}
            className="flex items-center gap-2 bg-card border border-border rounded-xl px-4 py-3 text-sm font-medium hover:border-primary/40 hover:bg-primary/5 transition-all text-left"
          >
            <Icon className={`w-4 h-4 ${color}`} />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
