// Personal AI match scoring — calibrated for a Python/Django fresher in India

export const USER_PROFILE = {
  name: "My Profile",
  skills: [
    "python", "django", "django rest framework", "drf", "rest api",
    "postgresql", "html", "css", "bootstrap", "git",
  ],
  experienceYears: 0, // fresher
  preferredLocations: [
    "remote", "anywhere", "worldwide", "kerala", "kochi", "bangalore", "bengaluru",
    "chennai", "hyderabad", "pune", "india",
  ],
  preferredTypes: ["internship", "fresher", "fulltime", "trainee"],
  preferredKeywords: [
    "python developer", "django developer", "backend developer", "software engineer",
    "junior backend", "junior python", "graduate software", "trainee software",
    "associate software", "python internship", "django internship", "backend intern",
    "rest api developer", "flask developer", "fastapi developer", "junior backend engineer",
  ],
  filterOutKeywords: [
    "java", "php", "sap", ".net", "c#", "ruby on rails", "perl", "cobol",
    "mainframe", "oracle dba", "sap abap", "mechanical", "civil", "electrical",
    "hardware engineer", "sales", "marketing", "finance", "accountant", "accounting",
    "hr ", "human resources", "medical", "nurse", "doctor", "pharmacist",
    "data analyst", // too different, unless python-focused
    "machine learning engineer", "ai researcher", "devops engineer", // too senior/specialist
  ],
  filterOutIfExperienceOver: 3, // reject if requires 3+ years (we allow 0-2)
};

export interface MatchResult {
  score: number;
  reasons: string[];
  missingSkills: string[];
  isFiltered: boolean;
  filterReason?: string;
}

// Normalize text for comparison
function norm(s: string): string {
  return s.toLowerCase().trim();
}

// Check if text contains any of the given keywords
function containsAny(text: string, keywords: string[]): boolean {
  const t = norm(text);
  return keywords.some(k => t.includes(norm(k)));
}

// Extract minimum experience years from text
function extractMinExperience(text: string): number | null {
  // Patterns like "5+ years", "minimum 3 years", "3-5 years", "5 years experience"
  const patterns = [
    /(\d+)\s*\+\s*years?/i,
    /minimum\s*(\d+)\s*years?/i,
    /at\s+least\s+(\d+)\s*years?/i,
    /(\d+)\s*-\s*\d+\s*years?/i, // take lower bound
    /(\d+)\s*years?\s+of\s+experience/i,
    /experience\s*[:\-]\s*(\d+)/i,
  ];
  for (const pat of patterns) {
    const m = text.match(pat);
    if (m) return parseInt(m[1], 10);
  }
  return null;
}

export function scoreJob(
  job: {
    title: string;
    companyName: string;
    description: string;
    skills: string[];
    location: string;
    remote: boolean;
    employmentType: string;
    experience: string | null;
  }
): MatchResult {
  const fullText = `${job.title} ${job.companyName} ${job.description} ${job.skills.join(" ")} ${job.experience ?? ""}`;
  const titleNorm = norm(job.title);
  const descNorm = norm(job.description);

  // === Hard filters (auto-reject) ===

  // Reject if title/description contains irrelevant technologies
  for (const kw of USER_PROFILE.filterOutKeywords) {
    if (norm(job.title).includes(norm(kw)) || norm(job.companyName + " " + job.title).includes(norm(kw))) {
      return { score: 0, reasons: [], missingSkills: [], isFiltered: true, filterReason: `Filtered: contains "${kw}" in title` };
    }
  }

  // Reject if requires more experience than we have
  const minExp = extractMinExperience(fullText);
  if (minExp !== null && minExp > USER_PROFILE.filterOutIfExperienceOver) {
    return { score: 0, reasons: [], missingSkills: [], isFiltered: true, filterReason: `Filtered: requires ${minExp}+ years experience` };
  }

  // Reject if explicitly non-IT / irrelevant domain
  const nonITSignals = [
    "civil engineer", "mechanical engineer", "sales executive", "hr manager", "financial analyst", "medical officer",
    "product manager", "project manager", "social media", "game tester", "survey taker", "customer support",
    "customer success", "content writer", "graphic designer", "video editor", "seo specialist", "digital marketing",
    "business analyst", "data entry", "office manager", "executive assistant", "legal counsel", "real estate",
    "recruiter", "talent acquisition", "operations manager", "account manager", "sales manager", "marketing manager",
    "spontanea", "candidatura", "freecash", "survey", "tester (non-tech)",
  ];
  for (const sig of nonITSignals) {
    if (titleNorm.includes(sig.toLowerCase())) {
      return { score: 0, reasons: [], missingSkills: [], isFiltered: true, filterReason: `Filtered: non-IT role (${sig})` };
    }
  }

  // Require at least SOME tech relevance — job title or description must mention a programming language or tech concept
  const techSignals = ["python", "django", "fastapi", "flask", "backend", "back-end", "software", "developer", "engineer", "programmer", "api", "database", "web", "code", "coding", "fullstack", "devops", "sre", "data science", "ml ", "ai ", "machine learning", "cloud", "aws", "gcp", "azure", "docker", "kubernetes", "linux", "rest", "graphql", "sql", "postgresql", "mongodb", "redis", "celery", "intern"];
  const hasTechSignal = techSignals.some(t => titleNorm.includes(t) || descNorm.slice(0, 500).includes(t));
  if (!hasTechSignal) {
    return { score: 0, reasons: [], missingSkills: [], isFiltered: true, filterReason: "Filtered: no tech relevance detected" };
  }

  // === Positive scoring ===
  let score = 0;
  const reasons: string[] = [];
  const missingSkills: string[] = [];

  // 1. TITLE MATCH (0-25 pts) — does the job title match what we're looking for?
  let titleScore = 0;
  if (containsAny(titleNorm, ["python", "django", "fastapi", "flask"])) {
    titleScore = 25;
    reasons.push("Job title matches your Python/Django focus");
  } else if (containsAny(titleNorm, ["backend", "back-end", "back end", "software engineer", "full stack", "fullstack"])) {
    titleScore = 18;
    reasons.push("Backend/Software Engineer role");
  } else if (containsAny(titleNorm, ["intern", "trainee", "graduate", "associate", "junior"])) {
    titleScore = 15;
    reasons.push("Entry-level opportunity");
  } else if (containsAny(titleNorm, ["developer", "programmer", "engineer", "web"])) {
    titleScore = 10;
    reasons.push("Developer role");
  }
  score += titleScore;

  // 2. SKILL MATCH (0-40 pts)
  const jobSkillsNorm = job.skills.map(s => norm(s));
  const matched: string[] = [];

  for (const skill of jobSkillsNorm) {
    const isUserSkill = USER_PROFILE.skills.some(us => skill.includes(us) || us.includes(skill));
    if (isUserSkill) {
      matched.push(skill);
    } else {
      // Only flag as missing if it seems important (not generic like "communication")
      const genericSkills = ["communication", "teamwork", "leadership", "problem solving", "analytical", "english"];
      if (!genericSkills.some(g => skill.includes(g))) {
        missingSkills.push(skill);
      }
    }
  }

  if (jobSkillsNorm.length > 0) {
    const skillRatio = matched.length / jobSkillsNorm.length;
    const skillPts = Math.round(skillRatio * 40);
    score += skillPts;
    if (matched.length > 0) {
      reasons.push(`You have ${matched.length}/${jobSkillsNorm.length} required skills: ${matched.slice(0, 3).join(", ")}`);
    }
  } else {
    // No skills listed — check description for Python keywords
    if (containsAny(descNorm, ["python", "django", "fastapi", "flask"])) {
      score += 20;
      reasons.push("Description mentions Python technologies");
    } else {
      score += 10; // neutral
    }
  }

  // 3. EXPERIENCE MATCH (0-20 pts)
  if (minExp === null || minExp === 0) {
    score += 20;
    reasons.push("No strict experience requirement");
  } else if (minExp <= 1) {
    score += 18;
    reasons.push("Suitable for 0-1 year experience");
  } else if (minExp <= 2) {
    score += 12;
    reasons.push("Requires up to 2 years experience");
  } else {
    score += 5;
    reasons.push(`Requires ${minExp}+ years (slightly above your level)`);
  }

  // 4. LOCATION / REMOTE (0-15 pts)
  const locNorm = norm(job.location);
  if (job.remote || containsAny(locNorm, ["remote", "anywhere", "worldwide", "work from home", "wfh"])) {
    score += 15;
    reasons.push("Remote job — work from anywhere");
  } else if (USER_PROFILE.preferredLocations.some(l => locNorm.includes(l))) {
    score += 12;
    reasons.push(`Located in ${job.location} — one of your preferred cities`);
  } else if (containsAny(locNorm, ["india", "pan india"])) {
    score += 10;
    reasons.push("India-based role");
  } else {
    score += 3;
    reasons.push(`Location: ${job.location}`);
  }

  // 5. EMPLOYMENT TYPE BONUS
  if (job.employmentType === "internship") {
    score = Math.min(100, score + 5);
    reasons.push("Internship — great for getting started");
  } else if (job.employmentType === "fresher") {
    score = Math.min(100, score + 5);
    reasons.push("Fresher-friendly role");
  }

  // Cap at 100
  score = Math.min(100, Math.max(0, score));

  return {
    score,
    reasons,
    missingSkills: missingSkills.slice(0, 8),
    isFiltered: false,
  };
}
