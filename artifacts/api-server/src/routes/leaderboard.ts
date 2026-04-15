import { Router, type IRouter } from "express";
import { desc, sql } from "drizzle-orm";
import { db, bossResultsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/leaderboard", async (_req, res): Promise<void> => {
  const results = await db
    .select()
    .from(bossResultsTable)
    .orderBy(desc(bossResultsTable.percentage), bossResultsTable.timeMs)
    .limit(50);

  const entries = results.map((r, idx) => ({
    rank: idx + 1,
    userId: r.userId,
    username: r.username,
    score: r.score,
    percentage: r.percentage,
    timeMs: r.timeMs,
    completedAt: r.completedAt.toISOString(),
  }));

  res.json(entries);
});

export default router;
