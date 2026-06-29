import { useParams, useLocation } from "wouter";
import { MapPin, ExternalLink, Wifi, Briefcase, Building2, Calendar, Brain, Star, BookOpen, ChevronRight, Bookmark, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { useGetJob, useSaveJob, useUpdateSavedJob } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useState } from "react";
import { getAuthHeaders } from "@/lib/api";

function formatSalary(min?: number | null, max?: number | null, currency = "INR") {
  const fmt = (n: number) => {
    if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
    if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
    return String(n);
  };
  const sym = currency === "INR" ? "₹" : "$";
  if (min && max) return `${sym}${fmt(min)}–${sym}${fmt(max)} per annum`;
  if (min) return `${sym}${fmt(min)}+ per annum`;
  return "Salary not disclosed";
}

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const jobId = parseInt(params.id, 10);

  const { data: job, isLoading, error } = useGetJob(jobId, { query: { enabled: !isNaN(jobId) } });
  const saveJob = useSaveJob();
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    if (!user) { setLocation("/login"); return; }
    await saveJob.mutateAsync({ jobId, data: { status: "bookmarked" }, request: { headers: getAuthHeaders() } } as Parameters<typeof saveJob.mutateAsync>[0]);
    setSaved(true);
  };

  if (isLoading) {
    return <div className="max-w-4xl mx-auto space-y-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="bg-card border border-border rounded-xl h-32 animate-pulse" />)}</div>;
  }

  if (error || !job) {
    return <div className="text-center py-20 text-muted-foreground">Job not found or no longer available.</div>;
  }

  const aiInsights = (job as typeof job & { aiInsights?: { requiredSkills?: string[]; niceToHave?: string[]; whoShouldApply?: string; difficultyLevel?: string; learningResources?: string[] } | null }).aiInsights;

  return (
    <div className="max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
        {/* Header card */}
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex gap-4">
            <div className="w-16 h-16 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary text-xl flex-shrink-0">
              {job.companyLogo ? <img src={job.companyLogo} alt={job.companyName} className="w-full h-full object-contain rounded-xl" /> : job.companyName.charAt(0)}
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-foreground">{job.title}</h1>
              <p className="text-muted-foreground flex items-center gap-1 mt-1">
                <Building2 className="w-4 h-4" /> {job.companyName}
              </p>
              <div className="flex flex-wrap gap-3 mt-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{job.location}</span>
                {job.remote && <span className="flex items-center gap-1 text-emerald-400"><Wifi className="w-4 h-4" />Remote OK</span>}
                {job.experience && <span className="flex items-center gap-1"><Briefcase className="w-4 h-4" />{job.experience}</span>}
                <span className="flex items-center gap-1"><Calendar className="w-4 h-4" />{new Date(job.postedDate).toLocaleDateString("en-IN")}</span>
              </div>
            </div>
          </div>

          <div className="mt-5 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <p className="text-emerald-300 font-semibold text-lg">{formatSalary(job.salaryMin, job.salaryMax, job.currency)}</p>
          </div>

          <div className="flex gap-3 mt-5">
            <Button className="flex-1" asChild>
              <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer">
                Apply Now <ExternalLink className="w-4 h-4 ml-2" />
              </a>
            </Button>
            <Button variant="outline" onClick={handleSave} disabled={saved}>
              {saved ? <><CheckCircle className="w-4 h-4 mr-2 text-emerald-400" />Saved</> : <><Bookmark className="w-4 h-4 mr-2" />Save</>}
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-5">
          {/* Description */}
          <div className="lg:col-span-2 space-y-5">
            {/* Skills */}
            {job.skills && job.skills.length > 0 && (
              <div className="bg-card border border-border rounded-xl p-5">
                <h2 className="font-semibold mb-3">Required Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((s) => (
                    <span key={s} className="text-sm px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">{s}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            <div className="bg-card border border-border rounded-xl p-5">
              <h2 className="font-semibold mb-3">Job Description</h2>
              {(job as typeof job & { description?: string }).description ? (
                <div className="prose prose-sm prose-invert max-w-none text-muted-foreground whitespace-pre-wrap leading-relaxed">
                  {(job as typeof job & { description?: string }).description}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">No description available. View the original listing for details.</p>
              )}
            </div>

            {/* Source info */}
            <div className="bg-card border border-border rounded-xl p-5">
              <h2 className="font-semibold mb-3">Job Source</h2>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Listed on <span className="text-foreground capitalize">{job.source}</span></p>
                  <p className="text-xs text-muted-foreground mt-0.5">Posted {new Date(job.postedDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
                </div>
                <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline text-sm flex items-center gap-1">
                  View original <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* AI Insights sidebar */}
          <div className="space-y-4">
            {aiInsights && (
              <div className="bg-card border border-primary/30 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-primary" />
                  <h2 className="font-semibold">AI Insights</h2>
                </div>

                {aiInsights.whoShouldApply && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Who should apply</p>
                    <p className="text-sm text-foreground">{aiInsights.whoShouldApply}</p>
                  </div>
                )}

                {aiInsights.difficultyLevel && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Difficulty level</p>
                    <span className="text-sm px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">{aiInsights.difficultyLevel}</span>
                  </div>
                )}

                {aiInsights.niceToHave && aiInsights.niceToHave.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Nice to have</p>
                    <div className="flex flex-wrap gap-1">
                      {aiInsights.niceToHave.map((s: string) => (
                        <span key={s} className="text-xs px-2 py-0.5 rounded bg-secondary text-secondary-foreground">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {aiInsights.learningResources && aiInsights.learningResources.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1">
                      <BookOpen className="w-3 h-3" /> Learning resources
                    </p>
                    <ul className="space-y-1">
                      {aiInsights.learningResources.map((r: string) => (
                        <li key={r} className="text-xs text-primary flex items-start gap-1">
                          <ChevronRight className="w-3 h-3 mt-0.5 flex-shrink-0" />{r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Employment type */}
            <div className="bg-card border border-border rounded-xl p-5 space-y-3">
              <h3 className="font-semibold text-sm">Job Details</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Type</span>
                  <span className="capitalize">{job.employmentType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category</span>
                  <span>{job.category}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Remote</span>
                  <span>{job.remote ? "Yes" : "On-site"}</span>
                </div>
                {job.expiryDate && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Apply by</span>
                    <span>{new Date(job.expiryDate).toLocaleDateString("en-IN")}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
