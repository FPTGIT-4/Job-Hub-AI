import { Router, type IRouter } from "express";
import { db, jobsTable, companiesTable, usersTable } from "@workspace/db";
import { eq, sql, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/analytics/overview", async (_req, res): Promise<void> => {
  const [{ totalJobs }] = await db.select({ totalJobs: sql<number>`count(*)::int` }).from(jobsTable);
  const [{ totalCompanies }] = await db.select({ totalCompanies: sql<number>`count(*)::int` }).from(companiesTable);

  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);

  const [{ jobsToday }] = await db.select({ jobsToday: sql<number>`count(*)::int` }).from(jobsTable).where(sql`${jobsTable.postedDate} >= ${yesterday}`);
  const [{ jobsThisWeek }] = await db.select({ jobsThisWeek: sql<number>`count(*)::int` }).from(jobsTable).where(sql`${jobsTable.postedDate} >= ${weekAgo}`);
  const [{ remoteCount }] = await db.select({ remoteCount: sql<number>`count(*)::int` }).from(jobsTable).where(eq(jobsTable.remote, true));
  const [{ avgSalary }] = await db.select({ avgSalary: sql<number>`avg(salary_min)::numeric` }).from(jobsTable).where(sql`salary_min is not null`);

  const remotePercentage = totalJobs > 0 ? Math.round(((remoteCount ?? 0) / totalJobs) * 100) : 0;

  res.json({
    totalJobs: totalJobs ?? 0,
    jobsToday: jobsToday ?? 0,
    jobsThisWeek: jobsThisWeek ?? 0,
    remotePercentage,
    avgSalary: avgSalary ? Math.round(Number(avgSalary)) : null,
    totalCompanies: totalCompanies ?? 0,
  });
});

router.get("/analytics/skills", async (_req, res): Promise<void> => {
  const jobs = await db.select({ skills: jobsTable.skills }).from(jobsTable).limit(500);
  const skillCount: Record<string, number> = {};
  for (const job of jobs) {
    for (const skill of job.skills) {
      const s = skill.trim();
      if (s) skillCount[s] = (skillCount[s] ?? 0) + 1;
    }
  }
  const sorted = Object.entries(skillCount)
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);
  res.json(sorted);
});

router.get("/analytics/locations", async (_req, res): Promise<void> => {
  const result = await db
    .select({ location: jobsTable.location, count: sql<number>`count(*)::int` })
    .from(jobsTable)
    .groupBy(jobsTable.location)
    .orderBy(desc(sql`count(*)`))
    .limit(10);
  res.json(result.map(r => ({ location: r.location, count: r.count })));
});

router.get("/analytics/companies", async (_req, res): Promise<void> => {
  const result = await db
    .select({
      companyId: jobsTable.companyId,
      companyName: jobsTable.companyName,
      logo: jobsTable.companyLogo,
      jobCount: sql<number>`count(*)::int`,
    })
    .from(jobsTable)
    .groupBy(jobsTable.companyId, jobsTable.companyName, jobsTable.companyLogo)
    .orderBy(desc(sql`count(*)`))
    .limit(10);
  res.json(result.map(r => ({ companyId: r.companyId, companyName: r.companyName, logo: r.logo, jobCount: r.jobCount })));
});

export default router;
