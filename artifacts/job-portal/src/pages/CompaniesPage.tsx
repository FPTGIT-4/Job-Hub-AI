import { useState } from "react";
import { useLocation } from "wouter";
import { Search, Building2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { useListCompanies, useListFeaturedCompanies } from "@workspace/api-client-react";

export default function CompaniesPage() {
  const [, setLocation] = useLocation();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");

  const { data: all } = useListCompanies({ q: search || undefined });
  const { data: featured } = useListFeaturedCompanies();

  const companies = search ? (all ?? []) : (all ?? []);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Companies</h1>
        <p className="text-muted-foreground text-sm mt-1">Explore top IT companies hiring Python developers</p>
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search companies..."
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") setSearch(q); }}
            className="pl-10 bg-card"
          />
        </div>
        <Button onClick={() => setSearch(q)}>Search</Button>
      </div>

      {!search && featured && featured.length > 0 && (
        <div>
          <h2 className="font-semibold mb-4">Featured Companies</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {featured.map((c, i) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ scale: 1.03 }}
                onClick={() => setLocation(`/companies/${c.id}`)}
                className="bg-card border border-border border-amber-500/30 rounded-xl p-5 text-center cursor-pointer hover:border-amber-500/60 transition-colors"
              >
                <div className="w-14 h-14 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary mx-auto mb-3 text-lg overflow-hidden">
                  {c.logo ? <img src={c.logo} alt={c.name} className="w-full h-full object-contain rounded-xl" /> : c.name.charAt(0)}
                </div>
                <p className="font-medium text-sm">{c.name}</p>
                {c.industry && <p className="text-xs text-muted-foreground mt-0.5">{c.industry}</p>}
                <p className="text-xs text-primary mt-1">{c.jobCount} jobs</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <div>
        {search && <h2 className="font-semibold mb-4">Results for "{search}"</h2>}
        {!search && <h2 className="font-semibold mb-4">All Companies</h2>}
        {companies.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground bg-card border border-border rounded-xl">
            <Building2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p>No companies found</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies.map((c, i) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => setLocation(`/companies/${c.id}`)}
                className="bg-card border border-border rounded-xl p-4 cursor-pointer hover:border-primary/50 transition-colors"
              >
                <div className="flex gap-3 items-start">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center font-bold text-primary flex-shrink-0 overflow-hidden">
                    {c.logo ? <img src={c.logo} alt={c.name} className="w-full h-full object-contain" /> : c.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">{c.name}</p>
                    {c.industry && <p className="text-xs text-muted-foreground">{c.industry}</p>}
                    {c.location && <p className="text-xs text-muted-foreground mt-0.5">{c.location}</p>}
                    <p className="text-xs text-primary mt-1.5">{c.jobCount} open positions</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
