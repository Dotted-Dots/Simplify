import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, answersTable, usersTable } from "@workspace/db";
import {
  RecordAnswerBody,
} from "@workspace/api-zod";
import { getUserFromRequest } from "./auth";

const router: IRouter = Router();

function xpForCorrect(difficulty: number, timeMs: number): number {
  const base = difficulty * 30;
  const speedBonus = timeMs < 10000 ? 20 : timeMs < 20000 ? 10 : 0;
  return base + speedBonus;
}

function levelFromXp(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100)) + 1;
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function calculateStreak(currentStreak: number, lastStreakDate: Date | null): number {
  const today = startOfDay(new Date());
  if (!lastStreakDate) return 1;
  const last = startOfDay(new Date(lastStreakDate));
  const diffDays = Math.round((today.getTime() - last.getTime()) / 86400000);
  if (diffDays === 0) return currentStreak;        // already counted today
  if (diffDays === 1) return currentStreak + 1;    // consecutive day
  return 1;                                         // streak broken, reset
}

router.post("/progress", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = RecordAnswerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { questionId, topic, correct, timeMs, difficulty } = parsed.data;
  const xpEarned = correct ? xpForCorrect(difficulty, timeMs) : 0;
  const newTotalXp = user.totalXp + xpEarned;
  const newLevel = levelFromXp(newTotalXp);

  // Update streak based on activity dates
  const newStreak = calculateStreak(user.streak, user.lastStreakDate);
  const today = startOfDay(new Date());

  const [answer] = await db.insert(answersTable).values({
    userId: user.id,
    questionId,
    topic,
    correct,
    timeMs,
    difficulty,
    xpEarned,
  }).returning();

  await db.update(usersTable)
    .set({
      totalXp: newTotalXp,
      level: newLevel,
      streak: newStreak,
      lastStreakDate: today,
      lastActiveAt: new Date(),
    })
    .where(eq(usersTable.id, user.id));

  res.status(201).json({
    id: answer.id,
    userId: answer.userId,
    questionId: answer.questionId,
    topic: answer.topic,
    correct: answer.correct,
    xpEarned,
    newTotalXp,
    newLevel,
  });
});

router.get("/progress", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const answers = await db.select().from(answersTable).where(eq(answersTable.userId, user.id));

  const totalAnswered = answers.length;
  const correctAnswers = answers.filter(a => a.correct).length;
  const overallAccuracy = totalAnswered > 0 ? correctAnswers / totalAnswered : 0;

  const topicMap = new Map<string, { total: number; correct: number; lastStudied: Date }>();
  for (const a of answers) {
    const existing = topicMap.get(a.topic) ?? { total: 0, correct: 0, lastStudied: a.createdAt };
    existing.total += 1;
    if (a.correct) existing.correct += 1;
    if (a.createdAt > existing.lastStudied) existing.lastStudied = a.createdAt;
    topicMap.set(a.topic, existing);
  }

  const recentTopics = Array.from(topicMap.entries())
    .map(([topic, stats]) => ({
      topic,
      totalAnswered: stats.total,
      correctAnswers: stats.correct,
      accuracy: stats.total > 0 ? stats.correct / stats.total : 0,
      level: Math.floor(stats.total / 5) + 1,
      lastStudied: stats.lastStudied.toISOString(),
    }))
    .sort((a, b) => b.lastStudied.localeCompare(a.lastStudied))
    .slice(0, 5);

  res.json({
    totalXp: user.totalXp,
    level: user.level,
    streak: user.streak,
    topicsStudied: topicMap.size,
    totalAnswered,
    correctAnswers,
    overallAccuracy,
    recentTopics,
  });
});

router.get("/progress/topics", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const rows = await db
    .select({
      topic: answersTable.topic,
      totalAnswered: sql<number>`count(*)::int`,
      correctAnswers: sql<number>`sum(case when ${answersTable.correct} then 1 else 0 end)::int`,
      lastStudied: sql<string>`max(${answersTable.createdAt})::text`,
    })
    .from(answersTable)
    .where(eq(answersTable.userId, user.id))
    .groupBy(answersTable.topic)
    .orderBy(desc(sql`max(${answersTable.createdAt})`));

  const completed = new Set(user.completedTopics ?? []);
  const topics = rows
    .filter(r => !completed.has(r.topic))
    .map(r => ({
      topic: r.topic,
      totalAnswered: r.totalAnswered,
      correctAnswers: r.correctAnswers,
      accuracy: r.totalAnswered > 0 ? r.correctAnswers / r.totalAnswered : 0,
      level: Math.floor(r.totalAnswered / 5) + 1,
      lastStudied: r.lastStudied,
    }));

  res.json(topics);
});

router.get("/progress/weak-spots", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const rows = await db
    .select({
      topic: answersTable.topic,
      totalAnswered: sql<number>`count(*)::int`,
      correctAnswers: sql<number>`sum(case when ${answersTable.correct} then 1 else 0 end)::int`,
      lastStudied: sql<string>`max(${answersTable.createdAt})::text`,
    })
    .from(answersTable)
    .where(eq(answersTable.userId, user.id))
    .groupBy(answersTable.topic)
    .having(sql`count(*) >= 3`);

  const completed = new Set(user.completedTopics ?? []);
  const topics = rows
    .filter(r => !completed.has(r.topic))
    .map(r => ({
      topic: r.topic,
      totalAnswered: r.totalAnswered,
      correctAnswers: r.correctAnswers,
      accuracy: r.totalAnswered > 0 ? r.correctAnswers / r.totalAnswered : 0,
      level: Math.floor(r.totalAnswered / 5) + 1,
      lastStudied: r.lastStudied,
    }))
    .filter(t => t.accuracy < 0.7)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 5);

  res.json(topics);
});

router.post("/progress/complete-topic", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { topic } = req.body as { topic?: string };
  if (!topic || !topic.trim()) {
    res.status(400).json({ error: "topic is required" });
    return;
  }
  const cleanTopic = topic.trim();
  const existing = user.completedTopics ?? [];
  const next = existing.includes(cleanTopic) ? existing : [...existing, cleanTopic];
  const clearWeekly = user.weeklyTopic === cleanTopic;
  await db.update(usersTable)
    .set({ completedTopics: next, ...(clearWeekly ? { weeklyTopic: "" } : {}) })
    .where(eq(usersTable.id, user.id));
  res.json({ topic: cleanTopic, completedTopics: next });
});

router.post("/progress/uncomplete-topic", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { topic } = req.body as { topic?: string };
  if (!topic || !topic.trim()) {
    res.status(400).json({ error: "topic is required" });
    return;
  }
  const cleanTopic = topic.trim();
  const existing = user.completedTopics ?? [];
  const next = existing.filter(t => t !== cleanTopic);
  await db.update(usersTable)
    .set({ completedTopics: next })
    .where(eq(usersTable.id, user.id));
  res.json({ topic: cleanTopic, completedTopics: next });
});

router.post("/progress/set-topic", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const { weeklyTopic } = req.body as { weeklyTopic?: string };
  if (!weeklyTopic || !weeklyTopic.trim()) {
    res.status(400).json({ error: "weeklyTopic is required" });
    return;
  }
  await db.update(usersTable).set({ weeklyTopic: weeklyTopic.trim() }).where(eq(usersTable.id, user.id));
  res.json({ weeklyTopic: weeklyTopic.trim() });
});

export default router;
