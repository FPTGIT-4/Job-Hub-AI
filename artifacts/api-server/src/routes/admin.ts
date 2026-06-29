import { Router, type IRouter } from "express";
import { db, importLogsTable, jobsTable, companiesTable, usersTable, resumesTable } from "@workspace/db";
import { desc, sql, eq } from "drizzle-orm";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.post("/admin/import", async (req, res): Promise<void> => {
  const { source = "all" } = req.body;
  const [log] = await db.insert(importLogsTable).values({ source, status: "running" }).returning();

  // Simulate an import (in production, this would kick off a background task)
  setTimeout(async () => {
    try {
      await db.update(importLogsTable).set({ status: "success", jobsImported: 0 }).where(eq(importLogsTable.id, log.id));
    } catch (e) {
      logger.error({ err: e }, "Import simulation failed");
    }
  }, 2000);

  res.json({ message: `Import started for source: ${source}` });
});

router.get("/admin/import-logs", async (req, res): Promise<void> => {
  const page = Math.max(1, parseInt(String(req.query.page || "1"), 10));
  const offset = (page - 1) * 20;
  const logs = await db.select().from(importLogsTable).orderBy(desc(importLogsTable.createdAt)).limit(20).offset(offset);
  res.json(logs.map(l => ({
    id: l.id,
    source: l.source,
    status: l.status,
    jobsImported: l.jobsImported,
    jobsUpdated: l.jobsUpdated,
    jobsDeleted: l.jobsDeleted,
    errors: l.errors,
    createdAt: l.createdAt.toISOString(),
  })));
});

router.get("/admin/stats", async (_req, res): Promise<void> => {
  const [{ totalJobs }] = await db.select({ totalJobs: sql<number>`count(*)::int` }).from(jobsTable);
  const [{ totalUsers }] = await db.select({ totalUsers: sql<number>`count(*)::int` }).from(usersTable);
  const [{ totalCompanies }] = await db.select({ totalCompanies: sql<number>`count(*)::int` }).from(companiesTable);
  const [{ totalImports }] = await db.select({ totalImports: sql<number>`count(*)::int` }).from(importLogsTable);
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  const [{ jobsLast24h }] = await db.select({ jobsLast24h: sql<number>`count(*)::int` }).from(jobsTable).where(sql`${jobsTable.postedDate} >= ${yesterday}`);
  const [{ pendingAiSummaries }] = await db.select({ pendingAiSummaries: sql<number>`count(*)::int` }).from(jobsTable).where(sql`${jobsTable.summary} is null`);

  res.json({
    totalJobs: totalJobs ?? 0,
    totalUsers: totalUsers ?? 0,
    totalCompanies: totalCompanies ?? 0,
    totalImports: totalImports ?? 0,
    jobsLast24h: jobsLast24h ?? 0,
    pendingAiSummaries: pendingAiSummaries ?? 0,
  });
});

export default router;
