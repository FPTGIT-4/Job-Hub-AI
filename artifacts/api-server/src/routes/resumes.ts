import { Router, type IRouter } from "express";
import { db, resumesTable, jobsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/resumes", requireAuth, async (req, res): Promise<void> => {
  const resumes = await db.select().from(resumesTable).where(eq(resumesTable.userId, req.userId!));
  res.json(resumes.map(r => ({
    id: r.id,
    userId: r.userId,
    fileName: r.fileName,
    fileUrl: r.fileUrl,
    extractedSkills: r.extractedSkills,
    uploadedAt: r.uploadedAt.toISOString(),
  })));
});

router.get("/resumes/:resumeId/match/:jobId", requireAuth, async (req, res): Promise<void> => {
  const resumeId = parseInt(String(req.params.resumeId), 10);
  const jobId = parseInt(String(req.params.jobId), 10);

  const [resume] = await db.select().from(resumesTable).where(eq(resumesTable.id, resumeId));
  const [job] = await db.select().from(jobsTable).where(eq(jobsTable.id, jobId));

  if (!resume || !job) {
    res.status(404).json({ error: "Resume or job not found" });
    return;
  }

  const resumeSkills = resume.extractedSkills.map(s => s.toLowerCase());
  const jobSkills = job.skills.map(s => s.toLowerCase());

  const matched = jobSkills.filter(s => resumeSkills.includes(s));
  const missing = jobSkills.filter(s => !resumeSkills.includes(s));
  const matchPct = jobSkills.length > 0 ? Math.round((matched.length / jobSkills.length) * 100) : 0;

  res.json({
    matchPercentage: matchPct,
    missingSkills: missing,
    strengths: matched,
    weaknesses: missing.slice(0, 3),
    suggestedImprovements: missing.slice(0, 3).map(s => `Learn and add ${s} to your resume`),
  });
});

export default router;
