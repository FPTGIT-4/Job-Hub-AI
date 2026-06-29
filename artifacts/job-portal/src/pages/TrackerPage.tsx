import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useListSavedJobs, useUpdateSavedJob, useRemoveSavedJob } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { getAuthHeaders } from "@/lib/api";
import { Trash2, ExternalLink } from "lucide-react";

const STATUSES = [
  { key: "bookmarked", label: "Bookmarked", color: "border-blue-500/50 bg-blue-500/5" },
  { key: "applied", label: "Applied", color: "border-amber-500/50 bg-amber-500/5" },
  { key: "interview", label: "Interview", color: "border-purple-500/50 bg-purple-500/5" },
  { key: "rejected", label: "Rejected", color: "border-red-500/50 bg-red-500/5" },
  { key: "offer", label: "Offer", color: "border-emerald-500/50 bg-emerald-500/5" },
  { key: "accepted", label: "Accepted", color: "border-green-500/50 bg-green-500/5" },
] as const;

const statusBadgeColors: Record<string, string> = {
  bookmarked: "text-blue-300",
  applied: "text-amber-300",
  interview: "text-purple-300",
  rejected: "text-red-300",
  offer: "text-emerald-300",
  accepted: "text-green-300",
};

export default function TrackerPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<string>("all");

  const { data, refetch } = useListSavedJobs(
    activeTab !== "all" ? { status: activeTab as "bookmarked" | "applied" | "interview" | "rejected" | "offer" | "accepted" } : undefined,
    { query: { enabled: !!user }, request: { headers: getAuthHeaders() } }
  );

  const updateJob = useUpdateSavedJob();
  const removeJob = useRemoveSavedJob();

  if (!user) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground mb-4">Log in to track your job applications</p>
        <Button onClick={() => setLocation("/login")}>Login</Button>
      </div>
    );
  }

  const handleStatusChange = async (jobId: number, newStatus: string) => {
    await updateJob.mutateAsync({
      jobId,
      data: { status: newStatus as "bookmarked" | "applied" | "interview" | "rejected" | "offer" | "accepted" },
      request: { headers: getAuthHeaders() }
    } as Parameters<typeof updateJob.mutateAsync>[0]);
    refetch();
  };

  const handleRemove = async (jobId: number) => {
    await removeJob.mutateAsync({ jobId, request: { headers: getAuthHeaders() } } as Parameters<typeof removeJob.mutateAsync>[0]);
    refetch();
  };

  const items = data ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Application Tracker</h1>
        <p className="text-muted-foreground text-sm mt-1">Track every job you bookmarked or applied to</p>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setActiveTab("all")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${activeTab === "all" ? "bg-primary text-primary-foreground" : "bg-card border border-border text-muted-foreground hover:text-foreground"}`}
        >
          All ({items.length})
        </button>
        {STATUSES.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${activeTab === key ? "bg-primary text-primary-foreground" : "bg-card border border-border text-muted-foreground hover:text-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Job cards */}
      {items.length === 0 ? (
        <div className="text-center py-16 bg-card border border-border rounded-xl">
          <p className="text-muted-foreground">No jobs tracked yet. Start saving jobs from the job listings.</p>
          <Button variant="ghost" size="sm" className="mt-3" onClick={() => setLocation("/jobs")}>Browse Jobs</Button>
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {items.map((item) => {
              const job = (item as typeof item & { job?: { id?: number; title?: string; companyName?: string; sourceUrl?: string; skills?: string[] } }).job;
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-card border border-border rounded-xl p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-sm">{job?.title ?? "Job"}</h3>
                          <p className="text-xs text-muted-foreground mt-0.5">{job?.companyName ?? ""}</p>
                        </div>
                        <div className="flex gap-2 flex-shrink-0">
                          {job?.sourceUrl && (
                            <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            onClick={() => handleRemove(item.jobId)}
                            className="text-muted-foreground hover:text-destructive transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      {/* Status change buttons */}
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {STATUSES.map(({ key, label }) => (
                          <button
                            key={key}
                            onClick={() => handleStatusChange(item.jobId, key)}
                            className={`text-xs px-2 py-0.5 rounded-full border transition-all ${item.status === key ? "bg-primary/20 border-primary text-primary font-medium" : "border-border text-muted-foreground hover:border-primary/50"}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
