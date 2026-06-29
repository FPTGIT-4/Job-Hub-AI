import { Router, type IRouter } from "express";
import { db, importLogsTable, jobsTable, companiesTable, usersTable } from "@workspace/db";
import { desc, sql, eq } from "drizzle-orm";
import { logger } from "../lib/logger";
import { runImport, getImportStatus } from "../services/importer.js";

const router: IRouter = Router();

router.post("/admin/import", async (req, res): Promise<void> => {
  const status = getImportStatus();
  if (status.isImporting) {
    res.status(409).json({ message: "Import already running, please wait" });
    return;
  }

  // Run in background, don't wait for it
  runImport().catch(err => logger.error({ err }, "Manual import failed"));

  res.json({ message: "Import started. Check /api/admin/import-status for progress." });
});

router.get("/admin/import-status", async (_req, res): Promise<void> => {
  const status = getImportStatus();
  res.json({
    isImporting: status.isImporting,
    lastImportTime: status.lastImportTime?.toISOString() ?? null,
    nextImportIn: status.lastImportTime
      ? Math.max(0, Math.round((status.lastImportTime.getTime() + 7200000 - Date.now()) / 60000))
      : null,
  });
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
  const [{ unscored }] = await db.select({ unscored: sql<number>`count(*)::int` }).from(jobsTable).where(sql`${jobsTable.matchScore} is null`);
  const [{ strongMatches }] = await db.select({ strongMatches: sql<number>`count(*)::int` }).from(jobsTable).where(sql`${jobsTable.matchScore} >= 70 and not ${jobsTable.isFiltered}`);

  const importStatus = getImportStatus();

  res.json({
    totalJobs: totalJobs ?? 0,
    totalUsers: totalUsers ?? 0,
    totalCompanies: totalCompanies ?? 0,
    totalImports: totalImports ?? 0,
    jobsLast24h: jobsLast24h ?? 0,
    unscoredJobs: unscored ?? 0,
    strongMatches: strongMatches ?? 0,
    importStatus: {
      isImporting: importStatus.isImporting,
      lastImportTime: importStatus.lastImportTime?.toISOString() ?? null,
    },
  });
});

export default router;
