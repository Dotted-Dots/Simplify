import { Router, type IRouter } from "express";
import { asc, desc } from "drizzle-orm";
import { db, bossResultsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/leaderboard", async (_req, res): Promise<void> => {
  // Rank by: correct answers (highest first), then time (fastest first),
  // then earliest completion as a tie-breaker.
  const results = await db
    .select()
    .from(bossResultsTable)
    .orderBy(desc(bossResultsTable.score), asc(bossResultsTable.timeMs), asc(bossResultsTable.completedAt))
    .limit(50);

  const entries = results.map((r, idx) => {
    const seconds = Math.max(1, Math.round(r.timeMs / 1000));
    // Combined sprint score: rewards correctness heavily and bonuses speed.
    // 1000 per correct + up to 200 speed bonus (fastest = 200, slowest = 0).
    // Cap at 200s sprint length so > 200s gives 0 bonus.
    const speedBonus = Math.max(0, Math.round(200 - (seconds * 200) / 200));
    const sprintScore = r.score * 1000 + speedBonus;

    return {
      rank: idx + 1,
      userId: r.userId,
      username: r.username,
      score: r.score,
      percentage: r.percentage,
      timeMs: r.timeMs,
      sprintScore,
      completedAt: r.completedAt.toISOString(),
    };
  });

  res.json(entries);
});

export default router;
