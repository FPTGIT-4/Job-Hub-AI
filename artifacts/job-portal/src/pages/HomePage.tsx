import { useState } from "react";
import { useLocation } from "wouter";
import { Search, Zap, Globe, BookOpen, Users, ArrowRight, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import { useListRecentJobs, useListFeaturedJobs, useListRemoteJobs, useListInternships, useListFresherJobs, useListFeaturedCompanies } from "@workspace/api-client-react";
import JobCard from "@/components/JobCard";

const quickFilters = [
  "Python", "Django", "FastAPI", "Flask", "Backend", "Remote", "Internship",
  "0-1 Years", "1-2 Years", "Kerala", "Bangalore", "Chennai", "Hyderabad", "Pune", "Delhi"
];

function FilterButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="text-xs px-3 py-1.5 rounded-full border border-border text-muted-foreground hover:border-primary hover:text-primary transition-all duration-150"
    >
      {label}
    </button>
  );
}

export default function HomePage() {
  const [, setLocation] = useLocation();
  const [searchInput, setSearchInput] = useState("");

  const { data: recentJobs } = useListRecentJobs();
  const { data: featuredJobs } = useListFeaturedJobs();
  const { data: remoteData } = useListRemoteJobs();
  const { data: internData } = useListInternships();
  const { data: fresherData } = useListFresherJobs();
  const { data: featuredCompanies } = useListFeaturedCompanies();

  const handleSearch = (q?: string) => {
    const term = q ?? searchInput;
    if (term.trim()) {
      setLocation(`/jobs?q=${encodeURIComponent(term.trim())}`);
    } else {
      setLocation("/jobs");
    }
  };

  const handleQuickFilter = (label: string) => {
    const locationFilters = ["Kerala", "Bangalore", "Chennai", "Hyderabad", "Pune", "Delhi"];
    if (locationFilters.includes(label)) {
      setLocation(`/jobs?location=${encodeURIComponent(label)}`);
    } else if (label === "Remote") {
      setLocation("/jobs/remote");
    } else if (label === "Internship") {
      setLocation("/jobs/internships");
    } else if (label === "0-1 Years" || label === "1-2 Years") {
      setLocation(`/jobs?experience=${encodeURIComponent(label)}`);
    } else {
      setLocation(`/jobs?q=${encodeURIComponent(label)}`);
    }
  };

  const todayCount = recentJobs?.length ?? 0;
  const remoteCount = remoteData?.total ?? 0;
  const internCount = internData?.total ?? 0;
  const fresherCount = fresherData?.total ?? 0;

  return (
    <div className="space-y-14">
      {/* Hero */}
      <section className="text-center space-y-6 pt-8 pb-4">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs mb-6">
            <Zap className="w-3 h-3" />
            AI-powered job matching for Python developers
          </div>
          <h1 className="text-5xl font-bold tracking-tight">
            Find Your Next<br />
            <span className="text-primary">Python & Django</span> Role
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-xl mx-auto">
            Curated IT jobs for Python developers, Django engineers, FastAPI specialists, and freshers across India.
          </p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }}
          className="max-w-2xl mx-auto">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search Python, Django, FastAPI, Backend..."
                className="pl-10 h-12 bg-card border-border"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
            <Button size="lg" className="h-12 px-6" onClick={() => handleSearch()}>
              Search Jobs
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 mt-3 justify-center">
            {quickFilters.map((f) => (
              <FilterButton key={f} label={f} onClick={() => handleQuickFilter(f)} />
            ))}
          </div>
        </motion.div>

        {/* Stats row */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}
          className="flex justify-center gap-8 pt-2">
          {[
            { label: "New Today", value: todayCount, icon: Zap },
            { label: "Remote Jobs", value: remoteCount, icon: Globe },
            { label: "Internships", value: internCount, icon: BookOpen },
            { label: "Fresher Roles", value: fresherCount, icon: Users },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="text-center">
              <div className="flex items-center justify-center gap-1 text-2xl font-bold text-primary">
                <Icon className="w-5 h-5" />
                {value}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">{label}</div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Job Tabs */}
      <section>
        <Tabs defaultValue="recent">
          <div className="flex items-center justify-between mb-4">
            <TabsList className="bg-card border border-border">
              <TabsTrigger value="recent">Today</TabsTrigger>
              <TabsTrigger value="featured">Featured</TabsTrigger>
              <TabsTrigger value="remote">Remote</TabsTrigger>
              <TabsTrigger value="internships">Internships</TabsTrigger>
              <TabsTrigger value="freshers">Freshers</TabsTrigger>
            </TabsList>
            <Button variant="ghost" size="sm" onClick={() => setLocation("/jobs")}>
              View all <ArrowRight className="w-3 h-3 ml-1" />
            </Button>
          </div>

          {[
            { value: "recent", jobs: recentJobs ?? [] },
            { value: "featured", jobs: featuredJobs ?? [] },
            { value: "remote", jobs: remoteData?.jobs ?? [] },
            { value: "internships", jobs: internData?.jobs ?? [] },
            { value: "freshers", jobs: fresherData?.jobs ?? [] },
          ].map(({ value, jobs }) => (
            <TabsContent key={value} value={value} className="space-y-3 mt-0">
              {jobs.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">No jobs available yet. Check back soon.</div>
              ) : (
                jobs.slice(0, 6).map((job, i) => <JobCard key={job.id} job={job as Parameters<typeof JobCard>[0]["job"]} index={i} />)
              )}
            </TabsContent>
          ))}
        </Tabs>
      </section>

      {/* Featured Companies */}
      {featuredCompanies && featuredCompanies.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Featured Companies</h2>
            <Button variant="ghost" size="sm" onClick={() => setLocation("/companies")}>
              All companies <ArrowRight className="w-3 h-3 ml-1" />
            </Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {featuredCompanies.map((c) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.03 }}
                onClick={() => setLocation(`/companies/${c.id}`)}
                className="bg-card border border-border rounded-xl p-4 text-center cursor-pointer hover:border-primary/40 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary mx-auto mb-2 text-sm">
                  {c.logo ? <img src={c.logo} alt={c.name} className="w-full h-full object-contain rounded-lg" /> : c.name.charAt(0)}
                </div>
                <p className="text-xs font-medium text-foreground truncate">{c.name}</p>
                <p className="text-xs text-muted-foreground">{c.jobCount} jobs</p>
              </motion.div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
