import { Router, type IRouter } from "express";
import { db, savedJobsTable, jobsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { formatJob } from "./companies";

const router: IRouter = Router();

function formatSaved(s: {
  id: number; userId: number; jobId: number; status: string; notes: string | null;
  createdAt: Date; updatedAt: Date; job: typeof jobsTable.$inferSelect;
}) {
  return {
    id: s.id,
    userId: s.userId,
    jobId: s.jobId,
    status: s.status,
    notes: s.notes,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
    job: formatJob(s.job),
  };
}

router.get("/saved-jobs", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId!;
  const { status } = req.query as { status?: string };

  let where = eq(savedJobsTable.userId, userId);
  if (status) {
    where = and(where, eq(savedJobsTable.status, status)) as typeof where;
  }

  const saved = await db.select({
    id: savedJobsTable.id,
    userId: savedJobsTable.userId,
    jobId: savedJobsTable.jobId,
    status: savedJobsTable.status,
    notes: savedJobsTable.notes,
    createdAt: savedJobsTable.createdAt,
    updatedAt: savedJobsTable.updatedAt,
    job: jobsTable,
  }).from(savedJobsTable).innerJoin(jobsTable, eq(savedJobsTable.jobId, jobsTable.id)).where(where).orderBy(desc(savedJobsTable.updatedAt));

  res.json(saved.map(formatSaved));
});

router.post("/saved-jobs/:jobId", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId!;
  const jobId = parseInt(String(req.params.jobId), 10);
  const { status = "bookmarked", notes } = req.body;

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, jobId));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const [existing] = await db.select().from(savedJobsTable).where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.jobId, jobId)));
  if (existing) {
    const [updated] = await db.update(savedJobsTable).set({ status, notes: notes ?? null }).where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.jobId, jobId))).returning();
    res.json(formatSaved({ ...updated, job }));
    return;
  }

  const [saved] = await db.insert(savedJobsTable).values({ userId, jobId, status, notes: notes ?? null }).returning();
  res.status(201).json(formatSaved({ ...saved, job }));
});

router.patch("/saved-jobs/:jobId", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId!;
  const jobId = parseInt(String(req.params.jobId), 10);
  const { status, notes } = req.body;

  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, jobId));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const update: Record<string, unknown> = {};
  if (status !== undefined) update.status = status;
  if (notes !== undefined) update.notes = notes;

  const [saved] = await db.update(savedJobsTable).set(update).where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.jobId, jobId))).returning();
  if (!saved) {
    res.status(404).json({ error: "Saved job not found" });
    return;
  }
  res.json(formatSaved({ ...saved, job }));
});

router.delete("/saved-jobs/:jobId", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId!;
  const jobId = parseInt(String(req.params.jobId), 10);

  await db.delete(savedJobsTable).where(and(eq(savedJobsTable.userId, userId), eq(savedJobsTable.jobId, jobId)));
  res.json({ message: "Removed" });
});

export default router;
