import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import questionsRouter from "./questions";
import progressRouter from "./progress";
import bossRouter from "./boss";
import leaderboardRouter from "./leaderboard";
import pipRouter from "./pip";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(questionsRouter);
router.use(progressRouter);
router.use(bossRouter);
router.use(leaderboardRouter);
router.use(pipRouter);

export default router;
