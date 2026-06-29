import { db, jobsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { scoreJob } from "./matcher.js";
import { logger } from "../lib/logger.js";

// Simple RSS/XML tag extractor with CDATA support
function extractTag(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`, "i");
  const m = xml.match(re);
  return m ? m[1].replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim() : "";
}

function extractAllItems(xml: string): string[] {
  const items: string[] = [];
  const re = /<item>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = re.exec(xml)) !== null) {
    items.push(m[1]);
  }
  return items;
}

function extractSkillsFromText(text: string): string[] {
  const knownSkills = [
    "Python", "Django", "FastAPI", "Flask", "REST API", "PostgreSQL", "MySQL",
    "SQLite", "Redis", "Celery", "Docker", "Kubernetes", "AWS", "GCP", "Azure",
    "Git", "HTML", "CSS", "JavaScript", "TypeScript", "React", "Vue", "Node.js",
    "Bootstrap", "Tailwind", "GraphQL", "MongoDB", "Elasticsearch", "Nginx",
    "Linux", "Bash", "CI/CD", "GitHub Actions", "Jenkins", "Terraform",
    "Pandas", "NumPy", "Scikit-learn", "TensorFlow", "PyTorch", "Airflow",
    "Kafka", "RabbitMQ", "DRF", "SQLAlchemy", "Pydantic",
  ];
  const t = text.toLowerCase();
  return knownSkills.filter(s => t.includes(s.toLowerCase()));
}

function isRemote(text: string): boolean {
  const t = text.toLowerCase();
  return t.includes("remote") || t.includes("work from home") || t.includes("wfh") || t.includes("anywhere") || t.includes("worldwide");
}

function detectEmploymentType(text: string): string {
  const t = text.toLowerCase();
  if (t.includes("intern") || t.includes("internship")) return "internship";
  if (t.includes("part-time") || t.includes("part time")) return "parttime";
  if (t.includes("contract")) return "contract";
  if (t.includes("fresher") || t.includes("fresh graduate")) return "fresher";
  return "fulltime";
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export interface ImportResult {
  source: string;
  fetched: number;
  inserted: number;
  filtered: number;
  errors: string[];
}

// =============================================
// RemoteOK JSON API
// =============================================
async function fetchRemoteOK(): Promise<ImportResult> {
  const result: ImportResult = { source: "remoteok", fetched: 0, inserted: 0, filtered: 0, errors: [] };
  const tags = ["python", "django", "fastapi", "backend"];

  for (const tag of tags) {
    try {
      await sleep(1500); // Be polite — rate limit
      const res = await fetch(`https://remoteok.com/api?tag=${tag}`, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; PersonalJobBot/1.0)",
          "Accept": "application/json",
        },
        signal: AbortSignal.timeout(15000),
      });

      if (!res.ok) {
        result.errors.push(`RemoteOK ${tag}: HTTP ${res.status}`);
        continue;
      }

      const data = await res.json() as unknown[];
      // First element is legal notice, skip it
      const jobs = data.slice(1) as Array<Record<string, unknown>>;
      result.fetched += jobs.length;

      for (const job of jobs) {
        const title = String(job["position"] ?? job["title"] ?? "");
        const companyName = String(job["company"] ?? "Unknown");
        const description = String(job["description"] ?? "");
        const location = String(job["location"] ?? "Remote");
        const url = String(job["url"] ?? job["apply_url"] ?? "");
        const dateStr = String(job["date"] ?? "");
        const tags = Array.isArray(job["tags"]) ? (job["tags"] as string[]).map(String) : [];
        const logo = String(job["company_logo"] ?? job["logo"] ?? "");

        if (!url || !title) continue;

        const skills = extractSkillsFromText(`${title} ${description} ${tags.join(" ")}`);
        const postedDate = dateStr ? new Date(dateStr) : new Date();
        const match = scoreJob({ title, companyName, description, skills, location, remote: true, employmentType: detectEmploymentType(title + " " + description), experience: null });

        try {
          await db.insert(jobsTable).values({
            title,
            companyName,
            companyLogo: logo || null,
            description: description.substring(0, 4000),
            skills,
            location,
            remote: true,
            employmentType: detectEmploymentType(title + " " + description),
            source: "remoteok",
            sourceUrl: url,
            postedDate,
            matchScore: match.score,
            matchReasons: match.reasons,
            missingSkills: match.missingSkills,
            isFiltered: match.isFiltered,
            category: "Python",
          }).onConflictDoUpdate({
            target: jobsTable.sourceUrl,
            set: {
              matchScore: match.score,
              matchReasons: match.reasons,
              missingSkills: match.missingSkills,
              isFiltered: match.isFiltered,
              updatedAt: new Date(),
            },
          });
          result.inserted++;
        } catch {
          // Likely duplicate
        }

        if (match.isFiltered) result.filtered++;
      }
    } catch (err) {
      result.errors.push(`RemoteOK ${tag}: ${String(err)}`);
    }
  }

  return result;
}

// =============================================
// We Work Remotely RSS
// =============================================
async function fetchWeWorkRemotely(): Promise<ImportResult> {
  const result: ImportResult = { source: "weworkremotely", fetched: 0, inserted: 0, filtered: 0, errors: [] };
  const feeds = [
    "https://weworkremotely.com/categories/remote-programming-jobs.rss",
    "https://weworkremotely.com/categories/remote-back-end-programming-jobs.rss",
  ];

  for (const feedUrl of feeds) {
    try {
      await sleep(1000);
      const res = await fetch(feedUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; PersonalJobBot/1.0)" },
        signal: AbortSignal.timeout(15000),
      });

      if (!res.ok) {
        result.errors.push(`WWR ${feedUrl}: HTTP ${res.status}`);
        continue;
      }

      const xml = await res.text();
      const items = extractAllItems(xml);
      result.fetched += items.length;

      for (const item of items) {
        const title = extractTag(item, "title");
        const link = extractTag(item, "link") || extractTag(item, "guid");
        const description = extractTag(item, "description");
        const pubDate = extractTag(item, "pubDate");
        const region = extractTag(item, "region");
        const jobType = extractTag(item, "jobtype");

        if (!link || !title) continue;

        // Parse "Job Title at Company" format
        const atIdx = title.lastIndexOf(" at ");
        const jobTitle = atIdx >= 0 ? title.substring(0, atIdx).trim() : title;
        const companyName = atIdx >= 0 ? title.substring(atIdx + 4).trim() : "Unknown";

        // Only keep Python/Backend related jobs
        const relevantText = `${jobTitle} ${description}`.toLowerCase();
        const isPythonRelated = ["python", "django", "fastapi", "flask", "backend", "backend developer", "software engineer"].some(k => relevantText.includes(k));
        if (!isPythonRelated) { result.filtered++; continue; }

        const skills = extractSkillsFromText(`${jobTitle} ${description}`);
        const postedDate = pubDate ? new Date(pubDate) : new Date();
        const isRemoteJob = isRemote(region + " " + description);
        const empType = detectEmploymentType(jobTitle + " " + description + " " + jobType);
        const match = scoreJob({ title: jobTitle, companyName, description: description.substring(0, 2000), skills, location: region || "Remote", remote: isRemoteJob, employmentType: empType, experience: null });

        try {
          await db.insert(jobsTable).values({
            title: jobTitle,
            companyName,
            description: description.substring(0, 4000),
            skills,
            location: region || "Remote",
            remote: isRemoteJob,
            employmentType: empType,
            source: "weworkremotely",
            sourceUrl: link,
            postedDate,
            matchScore: match.score,
            matchReasons: match.reasons,
            missingSkills: match.missingSkills,
            isFiltered: match.isFiltered,
            category: "Python",
          }).onConflictDoUpdate({
            target: jobsTable.sourceUrl,
            set: {
              matchScore: match.score,
              matchReasons: match.reasons,
              missingSkills: match.missingSkills,
              isFiltered: match.isFiltered,
              updatedAt: new Date(),
            },
          });
          result.inserted++;
        } catch {
          // duplicate
        }

        if (match.isFiltered) result.filtered++;
      }
    } catch (err) {
      result.errors.push(`WWR ${feedUrl}: ${String(err)}`);
    }
  }

  return result;
}

// =============================================
// Adzuna API (India)
// =============================================
async function fetchAdzuna(): Promise<ImportResult> {
  const result: ImportResult = { source: "adzuna", fetched: 0, inserted: 0, filtered: 0, errors: [] };

  const appId = process.env["ADZUNA_APP_ID"];
  const appKey = process.env["ADZUNA_APP_KEY"];
  if (!appId || !appKey) {
    result.errors.push("Adzuna API keys not configured (ADZUNA_APP_ID / ADZUNA_APP_KEY)");
    return result;
  }

  const keywords = ["python developer", "django developer", "backend developer python", "python internship"];

  for (const kw of keywords) {
    try {
      await sleep(1500);
      const params = new URLSearchParams({
        app_id: appId,
        app_key: appKey,
        results_per_page: "20",
        what: kw,
        where: "india",
        sort_by: "date",
        max_days_old: "7",
      });
      const url = `https://api.adzuna.com/v1/api/jobs/in/search/1?${params}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) { result.errors.push(`Adzuna "${kw}": HTTP ${res.status}`); continue; }

      const data = await res.json() as { results?: Array<Record<string, unknown>> };
      const jobs = data.results ?? [];
      result.fetched += jobs.length;

      for (const job of jobs) {
        const title = String((job["title"] as string) ?? "");
        const company = (job["company"] as Record<string, string> | null)?.["display_name"] ?? "Unknown";
        const location = (job["location"] as Record<string, string> | null)?.["display_name"] ?? "India";
        const description = String((job["description"] as string) ?? "");
        const applyUrl = String((job["redirect_url"] as string) ?? "");
        const salaryMin = typeof job["salary_min"] === "number" ? Math.round(job["salary_min"] as number) : null;
        const salaryMax = typeof job["salary_max"] === "number" ? Math.round(job["salary_max"] as number) : null;
        const created = String((job["created"] as string) ?? "");

        if (!applyUrl || !title) continue;

        const skills = extractSkillsFromText(`${title} ${description}`);
        const postedDate = created ? new Date(created) : new Date();
        const isRemoteJob = isRemote(description + " " + location);
        const empType = detectEmploymentType(title + " " + description);
        const match = scoreJob({ title, companyName: company, description, skills, location, remote: isRemoteJob, employmentType: empType, experience: null });

        try {
          await db.insert(jobsTable).values({
            title,
            companyName: company,
            description: description.substring(0, 4000),
            skills,
            location,
            remote: isRemoteJob,
            employmentType: empType,
            source: "adzuna",
            sourceUrl: applyUrl,
            postedDate,
            salaryMin,
            salaryMax,
            matchScore: match.score,
            matchReasons: match.reasons,
            missingSkills: match.missingSkills,
            isFiltered: match.isFiltered,
            category: "Python",
          }).onConflictDoUpdate({
            target: jobsTable.sourceUrl,
            set: {
              matchScore: match.score,
              matchReasons: match.reasons,
              missingSkills: match.missingSkills,
              isFiltered: match.isFiltered,
              updatedAt: new Date(),
            },
          });
          result.inserted++;
        } catch {
          // duplicate
        }

        if (match.isFiltered) result.filtered++;
      }
    } catch (err) {
      result.errors.push(`Adzuna "${kw}": ${String(err)}`);
    }
  }

  return result;
}

// =============================================
// Jooble API
// =============================================
async function fetchJooble(): Promise<ImportResult> {
  const result: ImportResult = { source: "jooble", fetched: 0, inserted: 0, filtered: 0, errors: [] };

  const apiKey = process.env["JOOBLE_API_KEY"];
  if (!apiKey) {
    result.errors.push("Jooble API key not configured (JOOBLE_API_KEY)");
    return result;
  }

  const keywords = ["Python Developer", "Django Developer", "Backend Developer", "Python Internship"];

  for (const kw of keywords) {
    try {
      await sleep(1500);
      const res = await fetch(`https://jooble.org/api/${apiKey}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keywords: kw, location: "India", page: 1, searchMode: 1 }),
        signal: AbortSignal.timeout(15000),
      });

      if (!res.ok) { result.errors.push(`Jooble "${kw}": HTTP ${res.status}`); continue; }

      const data = await res.json() as { jobs?: Array<Record<string, unknown>> };
      const jobs = data.jobs ?? [];
      result.fetched += jobs.length;

      for (const job of jobs) {
        const title = String((job["title"] as string) ?? "");
        const company = String((job["company"] as string) ?? "Unknown");
        const location = String((job["location"] as string) ?? "India");
        const description = String((job["snippet"] as string) ?? "");
        const applyUrl = String((job["link"] as string) ?? "");
        const salary = String((job["salary"] as string) ?? "");
        const updated = String((job["updated"] as string) ?? "");

        if (!applyUrl || !title) continue;

        const skills = extractSkillsFromText(`${title} ${description}`);
        const postedDate = updated ? new Date(updated) : new Date();
        const isRemoteJob = isRemote(description + " " + location);
        const empType = detectEmploymentType(title + " " + description);
        const match = scoreJob({ title, companyName: company, description, skills, location, remote: isRemoteJob, employmentType: empType, experience: null });

        try {
          await db.insert(jobsTable).values({
            title,
            companyName: company,
            description: description.substring(0, 4000),
            skills,
            location,
            remote: isRemoteJob,
            employmentType: empType,
            source: "jooble",
            sourceUrl: applyUrl,
            postedDate,
            matchScore: match.score,
            matchReasons: match.reasons,
            missingSkills: match.missingSkills,
            isFiltered: match.isFiltered,
            category: "Python",
          }).onConflictDoUpdate({
            target: jobsTable.sourceUrl,
            set: {
              matchScore: match.score,
              matchReasons: match.reasons,
              missingSkills: match.missingSkills,
              isFiltered: match.isFiltered,
              updatedAt: new Date(),
            },
          });
          result.inserted++;
        } catch {
          // duplicate
        }

        if (match.isFiltered) result.filtered++;
      }
    } catch (err) {
      result.errors.push(`Jooble "${kw}": ${String(err)}`);
    }
  }

  return result;
}

// =============================================
// Re-score all jobs without a match score
// =============================================
export async function rescoreUnscored(): Promise<number> {
  const jobs = await db
    .select()
    .from(jobsTable)
    .where(sql`${jobsTable.matchScore} is null`)
    .limit(200);

  let count = 0;
  for (const job of jobs) {
    const match = scoreJob({
      title: job.title,
      companyName: job.companyName,
      description: job.description,
      skills: job.skills,
      location: job.location,
      remote: job.remote,
      employmentType: job.employmentType,
      experience: job.experience,
    });
    await db.update(jobsTable).set({
      matchScore: match.score,
      matchReasons: match.reasons,
      missingSkills: match.missingSkills,
      isFiltered: match.isFiltered,
    }).where(eq(jobsTable.id, job.id));
    count++;
  }
  return count;
}

// =============================================
// Main import runner
// =============================================
let lastImportTime: Date | null = null;
let isImporting = false;

export function getImportStatus() {
  return { lastImportTime, isImporting };
}

export async function runImport(): Promise<ImportResult[]> {
  if (isImporting) {
    logger.info("Import already running, skipping");
    return [];
  }

  isImporting = true;
  logger.info("Starting job import...");

  const results: ImportResult[] = [];

  try {
    const [rok, wwr, adzuna, jooble] = await Promise.allSettled([
      fetchRemoteOK(),
      fetchWeWorkRemotely(),
      fetchAdzuna(),
      fetchJooble(),
    ]);

    for (const r of [rok, wwr, adzuna, jooble]) {
      if (r.status === "fulfilled") {
        results.push(r.value);
        logger.info({ source: r.value.source, fetched: r.value.fetched, inserted: r.value.inserted, filtered: r.value.filtered }, "Import source complete");
      } else {
        logger.error({ err: r.reason }, "Import source failed");
      }
    }

    // Rescore any unscored seeded jobs
    const rescored = await rescoreUnscored();
    if (rescored > 0) logger.info({ rescored }, "Rescored unscored jobs");

    lastImportTime = new Date();
    logger.info({ totalResults: results.length }, "Job import complete");
  } catch (err) {
    logger.error({ err }, "Import failed");
  } finally {
    isImporting = false;
  }

  return results;
}
