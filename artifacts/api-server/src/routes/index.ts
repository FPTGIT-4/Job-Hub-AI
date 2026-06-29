import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import jobsRouter from "./jobs";
import companiesRouter from "./companies";
import usersRouter from "./users";
import savedJobsRouter from "./savedJobs";
import analyticsRouter from "./analytics";
import adminRouter from "./admin";
import resumesRouter from "./resumes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(jobsRouter);
router.use(companiesRouter);
router.use(usersRouter);
router.use(savedJobsRouter);
router.use(analyticsRouter);
router.use(adminRouter);
router.use(resumesRouter);

export default router;
