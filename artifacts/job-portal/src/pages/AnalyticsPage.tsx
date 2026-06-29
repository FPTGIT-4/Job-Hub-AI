import { motion } from "framer-motion";
import { TrendingUp, Globe, Building2, MapPin, Briefcase } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { useGetAnalyticsOverview, useGetTopSkills, useGetTopLocations, useGetTopHiringCompanies } from "@workspace/api-client-react";

const COLORS = ["#6366f1", "#8b5cf6", "#06b6d4", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#3b82f6", "#84cc16", "#f97316"];

function StatCard({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: React.ElementType; color: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-card border border-border rounded-xl p-5">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${color}`}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm text-muted-foreground mt-0.5">{label}</div>
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) => {
  if (active && payload?.length) {
    return (
      <div className="bg-card border border-border rounded-lg px-3 py-2 text-sm shadow-lg">
        <p className="font-medium">{label}</p>
        <p className="text-primary">{payload[0].value} jobs</p>
      </div>
    );
  }
  return null;
};

export default function AnalyticsPage() {
  const { data: overview } = useGetAnalyticsOverview();
  const { data: topSkills } = useGetTopSkills();
  const { data: topLocations } = useGetTopLocations();
  const { data: topCompanies } = useGetTopHiringCompanies();

  const pieData = [
    { name: "Remote", value: overview?.remotePercentage ?? 0 },
    { name: "On-site", value: 100 - (overview?.remotePercentage ?? 0) },
  ];

  const formatSalary = (n: number | null | undefined) => {
    if (!n) return "N/A";
    if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
    return `₹${(n / 1000).toFixed(0)}K`;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Platform Analytics</h1>
        <p className="text-muted-foreground text-sm mt-1">Real-time insights into the Python job market</p>
      </div>

      {/* Overview stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard label="Total Jobs" value={overview?.totalJobs ?? 0} icon={Briefcase} color="bg-primary/20 text-primary" />
        <StatCard label="Added Today" value={overview?.jobsToday ?? 0} icon={TrendingUp} color="bg-emerald-500/20 text-emerald-400" />
        <StatCard label="This Week" value={overview?.jobsThisWeek ?? 0} icon={TrendingUp} color="bg-blue-500/20 text-blue-400" />
        <StatCard label="Remote %" value={`${overview?.remotePercentage ?? 0}%`} icon={Globe} color="bg-cyan-500/20 text-cyan-400" />
        <StatCard label="Avg Salary" value={formatSalary(overview?.avgSalary)} icon={Briefcase} color="bg-amber-500/20 text-amber-400" />
        <StatCard label="Companies" value={overview?.totalCompanies ?? 0} icon={Building2} color="bg-purple-500/20 text-purple-400" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Top Skills */}
        <div className="lg:col-span-2 bg-card border border-border rounded-xl p-5">
          <h2 className="font-semibold mb-4">Most In-Demand Skills</h2>
          {(topSkills ?? []).length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={(topSkills ?? []).slice(0, 10)} layout="vertical" margin={{ left: 60, right: 20 }}>
                <XAxis type="number" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <YAxis dataKey="skill" type="category" tick={{ fill: "#94a3b8", fontSize: 11 }} width={60} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {(topSkills ?? []).slice(0, 10).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Remote vs On-site pie */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="font-semibold mb-4">Remote vs On-site</h2>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" stroke="none">
                {pieData.map((_, i) => <Cell key={i} fill={i === 0 ? "#6366f1" : "#334155"} />)}
              </Pie>
              <Legend iconType="circle" wrapperStyle={{ fontSize: "12px" }} />
              <Tooltip formatter={(v) => `${v}%`} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Top Locations */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><MapPin className="w-4 h-4 text-primary" />Top Locations</h2>
          {(topLocations ?? []).length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={(topLocations ?? []).slice(0, 8)} margin={{ left: 0, right: 20, bottom: 20 }}>
                <XAxis dataKey="location" tick={{ fill: "#94a3b8", fontSize: 10 }} angle={-30} textAnchor="end" />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {(topLocations ?? []).slice(0, 8).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Top Hiring Companies */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h2 className="font-semibold mb-4 flex items-center gap-2"><Building2 className="w-4 h-4 text-primary" />Top Hiring Companies</h2>
          {(topCompanies ?? []).length === 0 ? (
            <div className="text-center text-muted-foreground text-sm py-12">No data yet</div>
          ) : (
            <div className="space-y-3">
              {(topCompanies ?? []).map((c, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">{i + 1}</div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{c.companyName}</p>
                    <div className="mt-1 h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${Math.min(100, (c.jobCount / ((topCompanies?.[0]?.jobCount ?? 1) || 1)) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm text-muted-foreground">{c.jobCount}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
