import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import questionsRouter from "./questions";
import progressRouter from "./progress";
import bossRouter from "./boss";
import leaderboardRouter from "./leaderboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(questionsRouter);
router.use(progressRouter);
router.use(bossRouter);
router.use(leaderboardRouter);

export default router;
