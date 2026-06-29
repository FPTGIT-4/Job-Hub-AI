import { Link } from "wouter";
import { MapPin, Clock, Briefcase, Wifi, Building2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import type { Job } from "@workspace/api-client-react";

interface JobCardProps {
  job: Job;
  index?: number;
}

function formatSalary(min?: number | null, max?: number | null, currency = "INR") {
  const fmt = (n: number) => {
    if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
    if (n >= 1000) return `${(n / 1000).toFixed(0)}K`;
    return String(n);
  };
  if (min && max) return `${currency === "INR" ? "₹" : "$"}${fmt(min)}–${fmt(max)}`;
  if (min) return `${currency === "INR" ? "₹" : "$"}${fmt(min)}+`;
  return null;
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const d = Math.floor(diff / 86400000);
  const h = Math.floor(diff / 3600000);
  if (d > 1) return `${d}d ago`;
  if (h > 0) return `${h}h ago`;
  return "Just now";
}

const typeColors: Record<string, string> = {
  fulltime: "bg-blue-500/20 text-blue-300 border-blue-500/30",
  parttime: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  contract: "bg-orange-500/20 text-orange-300 border-orange-500/30",
  internship: "bg-green-500/20 text-green-300 border-green-500/30",
  fresher: "bg-teal-500/20 text-teal-300 border-teal-500/30",
};

export default function JobCard({ job, index = 0 }: JobCardProps) {
  const salary = formatSalary(job.salaryMin, job.salaryMax, job.currency);
  const initial = job.companyName.charAt(0).toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04 }}
    >
      <Link href={`/jobs/${job.id}`}>
        <div className="group bg-card border border-border rounded-xl p-5 hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 transition-all duration-200 cursor-pointer">
          <div className="flex gap-4">
            <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary text-lg overflow-hidden">
              {job.companyLogo ? (
                <img src={job.companyLogo} alt={job.companyName} className="w-full h-full object-contain" />
              ) : initial}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">{job.title}</h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Building2 className="w-3 h-3" />{job.companyName}
                  </p>
                </div>
                {job.featured && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 whitespace-nowrap">Featured</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{job.location}</span>
                {job.remote && <span className="flex items-center gap-1 text-emerald-400"><Wifi className="w-3 h-3" />Remote</span>}
                {job.experience && <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{job.experience}</span>}
                {salary && <span className="text-emerald-400 font-medium">{salary}</span>}
              </div>

              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${typeColors[job.employmentType] ?? "bg-muted text-muted-foreground border-border"}`}>
                  {job.employmentType.charAt(0).toUpperCase() + job.employmentType.slice(1)}
                </span>
                {job.skills.slice(0, 4).map((s) => (
                  <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground">{s}</span>
                ))}
                {job.skills.length > 4 && (
                  <span className="text-xs text-muted-foreground">+{job.skills.length - 4}</span>
                )}
                <span className="ml-auto text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />{timeAgo(job.postedDate)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
