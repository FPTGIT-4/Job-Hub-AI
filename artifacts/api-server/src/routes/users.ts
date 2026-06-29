import { Router, type IRouter } from "express";
import { db, usersTable, savedJobsTable, jobsTable } from "@workspace/db";
import { eq, sql, desc, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { formatJob } from "./companies";

const router: IRouter = Router();

function safeUser(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    preferredSkills: user.preferredSkills,
    preferredLocations: user.preferredLocations,
    minSalary: user.minSalary,
    remotePreference: user.remotePreference,
    experienceLevel: user.experienceLevel,
    createdAt: user.createdAt.toISOString(),
  };
}

router.get("/users/profile", requireAuth, async (req, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(safeUser(user));
});

router.patch("/users/profile", requireAuth, async (req, res): Promise<void> => {
  const { name, preferredSkills, preferredLocations, minSalary, remotePreference, experienceLevel } = req.body;
  const update: Partial<typeof usersTable.$inferInsert> = {};
  if (name !== undefined) update.name = name;
  if (preferredSkills !== undefined) update.preferredSkills = preferredSkills;
  if (preferredLocations !== undefined) update.preferredLocations = preferredLocations;
  if (minSalary !== undefined) update.minSalary = minSalary;
  if (remotePreference !== undefined) update.remotePreference = remotePreference;
  if (experienceLevel !== undefined) update.experienceLevel = experienceLevel;

  const [user] = await db.update(usersTable).set(update).where(eq(usersTable.id, req.userId!)).returning();
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(safeUser(user));
});

router.get("/users/dashboard", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId!;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));

  // Count jobs added today
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const [{ jobsToday }] = await db.select({ jobsToday: sql<number>`count(*)::int` }).from(jobsTable).where(sql`${jobsTable.postedDate} >= ${yesterday}`);

  // Remote jobs count
  const [{ remoteJobs }] = await db.select({ remoteJobs: sql<number>`count(*)::int` }).from(jobsTable).where(eq(jobsTable.remote, true));

  // Saved job counts by status
  const [{ bookmarked }] = await db.select({ bookmarked: sql<number>`count(*)::int` }).from(savedJobsTable).where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.status, "bookmarked")));
  const [{ applied }] = await db.select({ applied: sql<number>`count(*)::int` }).from(savedJobsTable).where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.status, "applied")));
  const [{ interview }] = await db.select({ interview: sql<number>`count(*)::int` }).from(savedJobsTable).where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.status, "interview")));

  // Matching jobs based on user preferred skills
  let matchingJobs: ReturnType<typeof formatJob>[] = [];
  if (user && user.preferredSkills && user.preferredSkills.length > 0) {
    const skill = user.preferredSkills[0];
    const jobs = await db.select().from(jobsTable).where(sql`${jobsTable.skills}::text ilike ${'%' + skill + '%'}`).orderBy(desc(jobsTable.postedDate)).limit(5);
    matchingJobs = jobs.map(formatJob);
  } else {
    const jobs = await db.select().from(jobsTable).orderBy(desc(jobsTable.postedDate)).limit(5);
    matchingJobs = jobs.map(formatJob);
  }

  // Recent activity
  const recentSaved = await db.select({
    id: savedJobsTable.id,
    userId: savedJobsTable.userId,
    jobId: savedJobsTable.jobId,
    status: savedJobsTable.status,
    notes: savedJobsTable.notes,
    createdAt: savedJobsTable.createdAt,
    updatedAt: savedJobsTable.updatedAt,
    job: jobsTable,
  }).from(savedJobsTable).innerJoin(jobsTable, eq(savedJobsTable.jobId, jobsTable.id)).where(eq(savedJobsTable.userId, userId)).orderBy(desc(savedJobsTable.updatedAt)).limit(5);

  res.json({
    newJobsToday: jobsToday ?? 0,
    remoteJobs: remoteJobs ?? 0,
    matchingJobs,
    bookmarkedCount: bookmarked ?? 0,
    appliedCount: applied ?? 0,
    interviewCount: interview ?? 0,
    recentActivity: recentSaved.map((s) => ({
      id: s.id,
      userId: s.userId,
      jobId: s.jobId,
      status: s.status,
      notes: s.notes,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
      job: formatJob(s.job),
    })),
  });
});

export default router;
