import { Router, type IRouter } from "express";
import { db, jobsTable, companiesTable } from "@workspace/db";
import { eq, ilike, sql, desc, and, gte, or } from "drizzle-orm";
import { formatJob } from "./companies";

const router: IRouter = Router();

function buildJobFilters(query: Record<string, string | undefined>) {
  const filters = [];
  // Exclude hard-filtered jobs by default
  filters.push(eq(jobsTable.isFiltered, false));

  if (query.q) {
    filters.push(or(
      ilike(jobsTable.title, `%${query.q}%`),
      ilike(jobsTable.companyName, `%${query.q}%`),
      sql`${jobsTable.skills}::text ilike ${'%' + query.q + '%'}`
    ));
  }
  if (query.location) {
    filters.push(ilike(jobsTable.location, `%${query.location}%`));
  }
  if (query.remote === "true") {
    filters.push(eq(jobsTable.remote, true));
  }
  if (query.experience) {
    filters.push(ilike(jobsTable.experience, `%${query.experience}%`));
  }
  if (query.skill) {
    filters.push(sql`${jobsTable.skills}::text ilike ${'%' + query.skill + '%'}`);
  }
  if (query.category) {
    filters.push(eq(jobsTable.category, query.category));
  }
  if (query.company) {
    filters.push(ilike(jobsTable.companyName, `%${query.company}%`));
  }
  if (query.salaryMin) {
    filters.push(gte(jobsTable.salaryMin, parseInt(query.salaryMin, 10)));
  }
  if (query.minScore) {
    filters.push(sql`${jobsTable.matchScore} >= ${parseInt(query.minScore, 10)}`);
  }
  if (query.dateRange === "today") {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    filters.push(gte(jobsTable.postedDate, yesterday));
  } else if (query.dateRange === "week") {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    filters.push(gte(jobsTable.postedDate, weekAgo));
  } else if (query.dateRange === "month") {
    const monthAgo = new Date();
    monthAgo.setDate(monthAgo.getDate() - 30);
    filters.push(gte(jobsTable.postedDate, monthAgo));
  }
  return filters;
}

// Best matches (90%+ score)
router.get("/jobs/matched", async (req, res): Promise<void> => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10));
  const pageSize = Math.min(50, Math.max(1, parseInt(String(req.query.pageSize || "20"), 10)));
  const offset = (page - 1) * pageSize;
  const minScore = parseInt(String(req.query.minScore || "70"), 10);

  const where = and(
    eq(jobsTable.isFiltered, false),
    sql`${jobsTable.matchScore} >= ${minScore}`
  );
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(jobsTable).where(where);
  const jobs = await db.select().from(jobsTable).where(where)
    .orderBy(sql`${jobsTable.matchScore} desc`, desc(jobsTable.postedDate))
    .limit(pageSize).offset(offset);

  res.json({ jobs: jobs.map(formatJob), total: total ?? 0, page, pageSize, totalPages: Math.ceil((total ?? 0) / pageSize) });
});

router.get("/jobs/featured", async (_req, res): Promise<void> => {
  const jobs = await db.select().from(jobsTable)
    .where(and(eq(jobsTable.featured, true), eq(jobsTable.isFiltered, false)))
    .orderBy(desc(jobsTable.postedDate)).limit(6);
  res.json(jobs.map(formatJob));
});

router.get("/jobs/recent", async (_req, res): Promise<void> => {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const jobs = await db.select().from(jobsTable)
    .where(and(gte(jobsTable.postedDate, yesterday), eq(jobsTable.isFiltered, false)))
    .orderBy(desc(jobsTable.postedDate)).limit(10);
  res.json(jobs.map(formatJob));
});

router.get("/jobs/remote", async (req, res): Promise<void> => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10));
  const offset = (page - 1) * 20;
  const where = and(eq(jobsTable.remote, true), eq(jobsTable.isFiltered, false));
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(jobsTable).where(where);
  const jobs = await db.select().from(jobsTable).where(where).orderBy(desc(jobsTable.postedDate)).limit(20).offset(offset);
  res.json({ jobs: jobs.map(formatJob), total: total ?? 0, page, pageSize: 20, totalPages: Math.ceil((total ?? 0) / 20) });
});

router.get("/jobs/internships", async (req, res): Promise<void> => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10));
  const offset = (page - 1) * 20;
  const where = and(eq(jobsTable.employmentType, "internship"), eq(jobsTable.isFiltered, false));
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(jobsTable).where(where);
  const jobs = await db.select().from(jobsTable).where(where).orderBy(desc(jobsTable.postedDate)).limit(20).offset(offset);
  res.json({ jobs: jobs.map(formatJob), total: total ?? 0, page, pageSize: 20, totalPages: Math.ceil((total ?? 0) / 20) });
});

router.get("/jobs/freshers", async (req, res): Promise<void> => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10));
  const offset = (page - 1) * 20;
  const where = and(
    eq(jobsTable.isFiltered, false),
    or(eq(jobsTable.employmentType, "fresher"), ilike(jobsTable.experience, "%0%"), ilike(jobsTable.experience, "%fresher%"), ilike(jobsTable.experience, "%entry%"))
  );
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(jobsTable).where(where);
  const jobs = await db.select().from(jobsTable).where(where).orderBy(desc(jobsTable.postedDate)).limit(20).offset(offset);
  res.json({ jobs: jobs.map(formatJob), total: total ?? 0, page, pageSize: 20, totalPages: Math.ceil((total ?? 0) / 20) });
});

router.get("/jobs", async (req, res): Promise<void> => {
  const q = req.query as Record<string, string>;
  const page = Math.max(1, parseInt(q.page || "1", 10));
  const pageSize = Math.min(50, Math.max(1, parseInt(q.pageSize || "20", 10)));
  const offset = (page - 1) * pageSize;

  const filters = buildJobFilters(q);
  const where = filters.length > 0 ? and(...filters) : undefined;

  const sortBy = q.sort || "date";
  const orderBy = sortBy === "score"
    ? [sql`${jobsTable.matchScore} desc nulls last`, desc(jobsTable.postedDate)]
    : [desc(jobsTable.postedDate)];

  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(jobsTable).where(where);
  const jobs = await db.select().from(jobsTable).where(where).orderBy(...orderBy).limit(pageSize).offset(offset);

  res.json({
    jobs: jobs.map(formatJob),
    total: total ?? 0,
    page,
    pageSize,
    totalPages: Math.ceil((total ?? 0) / pageSize),
  });
});

router.get("/jobs/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, id));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  let company = null;
  if (job.companyId) {
    const [c] = await db.select().from(companiesTable).where(eq(companiesTable.id, job.companyId));
    if (c) {
      company = {
        id: c.id,
        name: c.name,
        logo: c.logo,
        website: c.website,
        industry: c.industry,
        size: c.size,
        location: c.location,
        jobCount: 0,
      };
    }
  }

  let aiInsights = null;
  if (job.aiInsights) {
    try {
      aiInsights = JSON.parse(job.aiInsights);
    } catch {
      // ignore
    }
  }

  res.json({
    ...formatJob(job),
    description: job.description,
    summary: job.summary,
    aiInsights,
    company,
  });
});

export default router;
