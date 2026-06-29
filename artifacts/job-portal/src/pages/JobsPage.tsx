import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { Search, SlidersHorizontal, X, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { motion, AnimatePresence } from "framer-motion";
import { useListJobs } from "@workspace/api-client-react";
import JobCard from "@/components/JobCard";

const categories = ["Python", "Django", "FastAPI", "Flask", "Backend", "Frontend", "DevOps", "Data Science"];
const experienceOptions = ["0-1 Years", "1-2 Years", "2-3 Years", "3-5 Years", "5+ Years"];
const locations = ["Remote", "Bangalore", "Hyderabad", "Chennai", "Pune", "Delhi", "Mumbai", "Kerala"];

export default function JobsPage() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(search);

  const [q, setQ] = useState(params.get("q") ?? "");
  const [location, setJobLocation] = useState(params.get("location") ?? "");
  const [remote, setRemote] = useState(params.get("remote") === "true");
  const [experience, setExperience] = useState(params.get("experience") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "");
  const [sortBy, setSortBy] = useState<"recent" | "salary" | "relevance">("recent");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading } = useListJobs({
    q: q || undefined,
    location: location || undefined,
    remote: remote || undefined,
    experience: experience || undefined,
    category: category || undefined,
    sortBy,
    page,
    pageSize: 20,
  });

  const handleSearch = () => {
    setPage(1);
  };

  const clearFilters = () => {
    setQ(""); setJobLocation(""); setRemote(false); setExperience(""); setCategory(""); setPage(1);
  };

  const hasFilters = q || location || remote || experience || category;

  return (
    <div className="flex gap-6">
      {/* Sidebar */}
      <aside className="hidden lg:block w-64 flex-shrink-0">
        <div className="bg-card border border-border rounded-xl p-5 space-y-5 sticky top-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">Filters</h3>
            {hasFilters && (
              <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-primary transition-colors flex items-center gap-1">
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Category</Label>
            <div className="space-y-1.5">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => { setCategory(category === c ? "" : c); setPage(1); }}
                  className={`w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors ${category === c ? "bg-primary text-primary-foreground" : "hover:bg-secondary text-foreground"}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Experience</Label>
            <div className="space-y-1.5">
              {experienceOptions.map((e) => (
                <button
                  key={e}
                  onClick={() => { setExperience(experience === e ? "" : e); setPage(1); }}
                  className={`w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors ${experience === e ? "bg-primary text-primary-foreground" : "hover:bg-secondary text-foreground"}`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Location</Label>
            <div className="space-y-1.5">
              {locations.map((l) => (
                <button
                  key={l}
                  onClick={() => {
                    if (l === "Remote") { setRemote(!remote); } else { setJobLocation(location === l ? "" : l); }
                    setPage(1);
                  }}
                  className={`w-full text-left text-sm px-3 py-1.5 rounded-lg transition-colors ${(l === "Remote" && remote) || location === l ? "bg-primary text-primary-foreground" : "hover:bg-secondary text-foreground"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 space-y-4">
        {/* Search bar */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search jobs, companies, skills..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="pl-10 bg-card"
            />
          </div>
          <Button onClick={handleSearch}>Search</Button>
          <Button variant="outline" className="lg:hidden" onClick={() => setShowFilters(!showFilters)}>
            <SlidersHorizontal className="w-4 h-4" />
          </Button>
        </div>

        {/* Results header */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Searching..." : `${data?.total ?? 0} jobs found`}
          </p>
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
            <SelectTrigger className="w-36 h-8 text-xs bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Most Recent</SelectItem>
              <SelectItem value="salary">Highest Salary</SelectItem>
              <SelectItem value="relevance">Relevance</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Jobs list */}
        <div className="space-y-3">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse h-24" />
            ))
          ) : data?.jobs.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">
              <Search className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="font-medium">No jobs found</p>
              <p className="text-sm mt-1">Try different keywords or clear filters</p>
            </div>
          ) : (
            <AnimatePresence>
              {data?.jobs.map((job, i) => (
                <JobCard key={job.id} job={job as Parameters<typeof JobCard>[0]["job"]} index={i} />
              ))}
            </AnimatePresence>
          )}
        </div>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-4">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm text-muted-foreground">Page {page} of {data.totalPages}</span>
            <Button variant="outline" size="sm" disabled={page === data.totalPages} onClick={() => setPage(p => p + 1)}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
