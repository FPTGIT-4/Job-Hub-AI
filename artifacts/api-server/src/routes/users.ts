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

  // Date anchors
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);

  // Parallel stats queries
  const [
    [{ newJobsToday }],
    [{ newJobsThisWeek }],
    [{ remoteJobs }],
    [{ internships }],
    [{ strongMatches }], // 90%+
    [{ goodMatches }],   // 70-89%
    [{ bookmarked }],
    [{ applied }],
    [{ interview }],
    [{ rejected }],
    [{ offerReceived }],
    [{ accepted }],
  ] = await Promise.all([
    db.select({ newJobsToday: sql<number>`count(*)::int` }).from(jobsTable)
      .where(sql`${jobsTable.postedDate} >= ${yesterday} and not ${jobsTable.isFiltered}`),
    db.select({ newJobsThisWeek: sql<number>`count(*)::int` }).from(jobsTable)
      .where(sql`${jobsTable.postedDate} >= ${weekAgo} and not ${jobsTable.isFiltered}`),
    db.select({ remoteJobs: sql<number>`count(*)::int` }).from(jobsTable)
      .where(sql`${jobsTable.remote} = true and not ${jobsTable.isFiltered}`),
    db.select({ internships: sql<number>`count(*)::int` }).from(jobsTable)
      .where(sql`${jobsTable.employmentType} = 'internship' and not ${jobsTable.isFiltered}`),
    db.select({ strongMatches: sql<number>`count(*)::int` }).from(jobsTable)
      .where(sql`${jobsTable.matchScore} >= 90 and not ${jobsTable.isFiltered}`),
    db.select({ goodMatches: sql<number>`count(*)::int` }).from(jobsTable)
      .where(sql`${jobsTable.matchScore} >= 70 and not ${jobsTable.isFiltered}`),
    db.select({ bookmarked: sql<number>`count(*)::int` }).from(savedJobsTable)
      .where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.status, "bookmarked"))),
    db.select({ applied: sql<number>`count(*)::int` }).from(savedJobsTable)
      .where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.status, "applied"))),
    db.select({ interview: sql<number>`count(*)::int` }).from(savedJobsTable)
      .where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.status, "interview"))),
    db.select({ rejected: sql<number>`count(*)::int` }).from(savedJobsTable)
      .where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.status, "rejected"))),
    db.select({ offerReceived: sql<number>`count(*)::int` }).from(savedJobsTable)
      .where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.status, "offer"))),
    db.select({ accepted: sql<number>`count(*)::int` }).from(savedJobsTable)
      .where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.status, "accepted"))),
  ]);

  // Best matching jobs (90%+ score, sorted by score)
  const bestMatches = await db.select().from(jobsTable)
    .where(sql`${jobsTable.matchScore} >= 70 and not ${jobsTable.isFiltered}`)
    .orderBy(sql`${jobsTable.matchScore} desc`, desc(jobsTable.postedDate))
    .limit(8);

  // New jobs today
  const newTodayJobs = await db.select().from(jobsTable)
    .where(sql`${jobsTable.postedDate} >= ${yesterday} and not ${jobsTable.isFiltered}`)
    .orderBy(sql`coalesce(${jobsTable.matchScore}, 0) desc`, desc(jobsTable.postedDate))
    .limit(6);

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
  }).from(savedJobsTable)
    .innerJoin(jobsTable, eq(savedJobsTable.jobId, jobsTable.id))
    .where(eq(savedJobsTable.userId, userId))
    .orderBy(desc(savedJobsTable.updatedAt))
    .limit(8);

  res.json({
    newJobsToday: newJobsToday ?? 0,
    newJobsThisWeek: newJobsThisWeek ?? 0,
    remoteJobs: remoteJobs ?? 0,
    internships: internships ?? 0,
    strongMatches: strongMatches ?? 0, // 90%+
    goodMatches: goodMatches ?? 0,     // 70%+
    bookmarkedCount: bookmarked ?? 0,
    appliedCount: applied ?? 0,
    interviewCount: interview ?? 0,
    rejectedCount: rejected ?? 0,
    offerCount: offerReceived ?? 0,
    acceptedCount: accepted ?? 0,
    bestMatches: bestMatches.map(formatJob),
    newTodayJobs: newTodayJobs.map(formatJob),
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
