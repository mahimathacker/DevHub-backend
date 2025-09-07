import { Router } from "express";
import hackathonRouter from "./hackathon.route";
import jobsRouter from "./jobs.route";
import resourcesRouter from "./resources.route";
import authRouter from "./auth.route";
import modulesRouter from "./modules.route";
import commentsRouter from "./comments.route";
import qaRouter from "./qanda.routes";
import tagsRouter from "./tags.route";

const router = Router();

router.use("/hackathons", hackathonRouter);
router.use("/jobs", jobsRouter);
router.use("/resources", resourcesRouter);
router.use("/auth", authRouter);
router.use("/modules", modulesRouter);
router.use("/comments", commentsRouter);
router.use("/qa", qaRouter);
router.use("/tags", tagsRouter);

export default router;