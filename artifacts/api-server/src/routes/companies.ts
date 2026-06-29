import { Router, type IRouter } from "express";
import { db, companiesTable, jobsTable } from "@workspace/db";
import { eq, ilike, sql, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/companies/featured", async (_req, res): Promise<void> => {
  const companies = await db
    .select({
      id: companiesTable.id,
      name: companiesTable.name,
      logo: companiesTable.logo,
      website: companiesTable.website,
      industry: companiesTable.industry,
      size: companiesTable.size,
      location: companiesTable.location,
    })
    .from(companiesTable)
    .where(eq(companiesTable.featured, "true"))
    .limit(12);

  const withCounts = await Promise.all(companies.map(async (c) => {
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(jobsTable).where(eq(jobsTable.companyId, c.id));
    return { ...c, jobCount: count ?? 0 };
  }));

  res.json(withCounts);
});

router.get("/companies", async (req, res): Promise<void> => {
  const { q, page = "1" } = req.query as { q?: string; page?: string };
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const offset = (pageNum - 1) * 20;

  let query = db.select({
    id: companiesTable.id,
    name: companiesTable.name,
    logo: companiesTable.logo,
    website: companiesTable.website,
    industry: companiesTable.industry,
    size: companiesTable.size,
    location: companiesTable.location,
  }).from(companiesTable);

  if (q) {
    query = query.where(ilike(companiesTable.name, `%${q}%`)) as typeof query;
  }

  const companies = await query.limit(20).offset(offset);
  const withCounts = await Promise.all(companies.map(async (c) => {
    const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(jobsTable).where(eq(jobsTable.companyId, c.id));
    return { ...c, jobCount: count ?? 0 };
  }));

  res.json(withCounts);
});

router.get("/companies/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [company] = await db.select().from(companiesTable).where(eq(companiesTable.id, id));
  if (!company) {
    res.status(404).json({ error: "Company not found" });
    return;
  }

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(jobsTable).where(eq(jobsTable.companyId, id));
  const recentJobs = await db.select().from(jobsTable).where(eq(jobsTable.companyId, id)).orderBy(desc(jobsTable.postedDate)).limit(5);

  res.json({
    id: company.id,
    name: company.name,
    logo: company.logo,
    website: company.website,
    industry: company.industry,
    size: company.size,
    location: company.location,
    description: company.description,
    jobCount: count ?? 0,
    recentJobs: recentJobs.map(formatJob),
  });
});

export function formatJob(job: typeof jobsTable.$inferSelect) {
  return {
    id: job.id,
    title: job.title,
    companyId: job.companyId,
    companyName: job.companyName,
    companyLogo: job.companyLogo,
    location: job.location,
    remote: job.remote,
    employmentType: job.employmentType,
    experience: job.experience,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    currency: job.currency,
    skills: job.skills,
    category: job.category,
    source: job.source,
    sourceUrl: job.sourceUrl,
    postedDate: job.postedDate.toISOString(),
    expiryDate: job.expiryDate?.toISOString() ?? null,
    featured: job.featured,
    matchScore: job.matchScore,
    matchReasons: job.matchReasons,
    missingSkills: job.missingSkills,
    isFiltered: job.isFiltered,
    createdAt: job.createdAt.toISOString(),
  };
}

export default router;
