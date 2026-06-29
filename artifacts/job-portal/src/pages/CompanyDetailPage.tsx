import { useParams, useLocation } from "wouter";
import { Globe, MapPin, Building2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { useGetCompany } from "@workspace/api-client-react";
import JobCard from "@/components/JobCard";

export default function CompanyDetailPage() {
  const params = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const companyId = parseInt(params.id, 10);

  const { data: company, isLoading } = useGetCompany(companyId, { query: { enabled: !isNaN(companyId) } });

  if (isLoading) {
    return <div className="max-w-4xl mx-auto space-y-4">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-32 bg-card rounded-xl animate-pulse border border-border" />)}</div>;
  }

  if (!company) {
    return <div className="text-center py-20 text-muted-foreground">Company not found.</div>;
  }

  const recentJobs = (company as typeof company & { recentJobs?: Array<{ id: number; title: string; companyName: string; location: string; remote: boolean; employmentType: string; skills: string[]; postedDate: string; source: string; sourceUrl: string; currency: string; featured: boolean }> }).recentJobs ?? [];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-xl p-6">
        <div className="flex gap-4 items-start">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary text-2xl flex-shrink-0 overflow-hidden">
            {company.logo ? <img src={company.logo} alt={company.name} className="w-full h-full object-contain rounded-2xl" /> : company.name.charAt(0)}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{company.name}</h1>
            <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
              {company.industry && <span className="flex items-center gap-1"><Building2 className="w-4 h-4" />{company.industry}</span>}
              {company.location && <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{company.location}</span>}
              {company.size && <span className="flex items-center gap-1"><Users className="w-4 h-4" />{company.size}</span>}
              {company.website && (
                <a href={company.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-primary hover:underline">
                  <Globe className="w-4 h-4" />Website
                </a>
              )}
            </div>
            <p className="mt-1 text-primary font-medium">{company.jobCount} open positions</p>
          </div>
        </div>

        {(company as typeof company & { description?: string }).description && (
          <p className="mt-4 text-muted-foreground text-sm leading-relaxed">{(company as typeof company & { description?: string }).description}</p>
        )}

        <Button className="mt-4" onClick={() => setLocation(`/jobs?company=${encodeURIComponent(company.name)}`)}>
          View All Jobs
        </Button>
      </motion.div>

      {recentJobs.length > 0 && (
        <div>
          <h2 className="font-semibold mb-4">Recent Openings</h2>
          <div className="space-y-3">
            {recentJobs.map((job, i) => (
              <JobCard key={job.id} job={job as Parameters<typeof JobCard>[0]["job"]} index={i} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
