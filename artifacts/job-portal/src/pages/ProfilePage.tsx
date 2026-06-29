import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";
import { useUpdateUserProfile } from "@workspace/api-client-react";
import { getAuthHeaders } from "@/lib/api";
import { X, Plus } from "lucide-react";

const SKILL_SUGGESTIONS = ["Python", "Django", "FastAPI", "Flask", "PostgreSQL", "Redis", "Docker", "AWS", "REST API", "Celery"];
const LOCATION_OPTIONS = ["Remote", "Bangalore", "Hyderabad", "Chennai", "Pune", "Delhi", "Mumbai", "Kerala"];
const EXP_OPTIONS = ["0-1 Years", "1-2 Years", "2-3 Years", "3-5 Years", "5+ Years"];

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const updateProfile = useUpdateUserProfile();
  const [saved, setSaved] = useState(false);

  const [name, setName] = useState(user?.name ?? "");
  const [skills, setSkills] = useState<string[]>(user?.preferredSkills ?? []);
  const [locations, setLocations] = useState<string[]>(user?.preferredLocations ?? []);
  const [minSalary, setMinSalary] = useState<string>(user?.minSalary ? String(user.minSalary) : "");
  const [remote, setRemote] = useState(user?.remotePreference ?? false);
  const [expLevel, setExpLevel] = useState(user?.experienceLevel ?? "");
  const [newSkill, setNewSkill] = useState("");

  useEffect(() => {
    if (!user) setLocation("/login");
  }, [user]);

  const addSkill = (s: string) => {
    const trimmed = s.trim();
    if (trimmed && !skills.includes(trimmed)) setSkills([...skills, trimmed]);
    setNewSkill("");
  };

  const removeSkill = (s: string) => setSkills(skills.filter(k => k !== s));
  const toggleLocation = (l: string) => setLocations(locations.includes(l) ? locations.filter(x => x !== l) : [...locations, l]);

  const handleSave = async () => {
    await updateProfile.mutateAsync({
      data: {
        name: name || undefined,
        preferredSkills: skills,
        preferredLocations: locations,
        minSalary: minSalary ? parseInt(minSalary, 10) : null,
        remotePreference: remote,
        experienceLevel: expLevel || null,
      },
      request: { headers: getAuthHeaders() }
    } as Parameters<typeof updateProfile.mutateAsync>[0]);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (!user) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Your Profile</h1>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
        {/* Basic info */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-4">
          <h2 className="font-semibold">Basic Information</h2>
          <div className="grid gap-4">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} className="bg-background" />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input value={user.email} disabled className="bg-background opacity-60" />
            </div>
          </div>
        </div>

        {/* Preferences */}
        <div className="bg-card border border-border rounded-xl p-5 space-y-5">
          <h2 className="font-semibold">Job Preferences</h2>

          {/* Skills */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground uppercase tracking-wide">Preferred Skills</Label>
            <div className="flex flex-wrap gap-2">
              {skills.map(s => (
                <span key={s} className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-primary/20 text-primary border border-primary/30">
                  {s}
                  <button onClick={() => removeSkill(s)}><X className="w-3 h-3" /></button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                value={newSkill}
                onChange={e => setNewSkill(e.target.value)}
                placeholder="Add a skill..."
                className="bg-background h-8 text-sm"
                onKeyDown={e => { if (e.key === "Enter") { addSkill(newSkill); } }}
              />
              <Button size="sm" variant="outline" onClick={() => addSkill(newSkill)}><Plus className="w-3 h-3" /></Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SKILL_SUGGESTIONS.filter(s => !skills.includes(s)).map(s => (
                <button key={s} onClick={() => addSkill(s)} className="text-xs px-2 py-0.5 rounded-full border border-dashed border-border text-muted-foreground hover:border-primary hover:text-primary transition-colors">
                  + {s}
                </button>
              ))}
            </div>
          </div>

          {/* Preferred Locations */}
          <div className="space-y-2">
            <Label className="text-xs text-muted-foreground uppercase tracking-wide">Preferred Locations</Label>
            <div className="flex flex-wrap gap-2">
              {LOCATION_OPTIONS.map(l => (
                <button
                  key={l}
                  onClick={() => toggleLocation(l)}
                  className={`text-sm px-3 py-1 rounded-full border transition-colors ${locations.includes(l) ? "bg-primary/20 border-primary text-primary" : "border-border text-muted-foreground hover:border-primary/50"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          {/* Experience Level */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground uppercase tracking-wide">Experience Level</Label>
            <Select value={expLevel} onValueChange={setExpLevel}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Select experience level" />
              </SelectTrigger>
              <SelectContent>
                {EXP_OPTIONS.map(o => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {/* Salary */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground uppercase tracking-wide">Minimum Expected Salary (INR per year)</Label>
            <Input
              type="number"
              value={minSalary}
              onChange={e => setMinSalary(e.target.value)}
              placeholder="e.g. 500000"
              className="bg-background"
            />
          </div>

          {/* Remote preference */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Prefer Remote Work</p>
              <p className="text-xs text-muted-foreground">Get matched with remote-first jobs</p>
            </div>
            <Switch checked={remote} onCheckedChange={setRemote} />
          </div>
        </div>

        <div className="flex gap-3">
          <Button onClick={handleSave} disabled={updateProfile.isPending} className="flex-1">
            {saved ? "Saved!" : updateProfile.isPending ? "Saving..." : "Save Changes"}
          </Button>
          <Button variant="outline" onClick={() => { logout(); setLocation("/"); }}>
            Logout
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
