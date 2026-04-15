import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, answersTable, bossResultsTable, usersTable } from "@workspace/db";
import { ai } from "@workspace/integrations-gemini-ai";
import {
  SubmitBossChallengeBody,
} from "@workspace/api-zod";
import { getUserFromRequest } from "./auth";

const router: IRouter = Router();

const SAFETY_GUARD = `You are an AI tutor for Year 10 students aged 14-16.
ALL content must be strictly educational and age-appropriate for school.`;

router.post("/boss/generate", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const rows = await db
    .select({
      topic: answersTable.topic,
      totalAnswered: sql<number>`count(*)::int`,
    })
    .from(answersTable)
    .where(eq(answersTable.userId, user.id))
    .groupBy(answersTable.topic);

  if (rows.length === 0) {
    res.status(400).json({ error: "You need to study at least one topic before taking the Boss Challenge!" });
    return;
  }

  const topics = rows.map(r => r.topic);
  const topicList = topics.slice(0, 5).join(", ");

  const prompt = `${SAFETY_GUARD}

Generate exactly 10 Boss Challenge questions for a Year 10 student.
Topics studied: ${topicList}

RULES:
- Mix questions from the different topics provided
- These are BOSS LEVEL - harder than normal questions but still fair
- Make them feel epic - like defeating a final boss in a game
- Use visual/logical reasoning, not just recall
- Each question should test cross-topic thinking when possible

Return ONLY valid JSON:
{
  "questions": [
    {
      "id": "boss_${Date.now()}_0",
      "topic": "topic name",
      "questionText": "the question",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "explanation": "why this is correct",
      "difficulty": 3
    }
  ]
}

Generate exactly 10 questions. No extra text.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 8192, responseMimeType: "application/json" },
    });

    const raw = response.text ?? "{}";
    const parsed = JSON.parse(raw);

    res.json({
      questions: parsed.questions ?? [],
      topic: topicList,
      level: 3,
    });
  } catch (err) {
    req.log.error({ err }, "Error generating boss challenge");
    res.status(500).json({ error: "Failed to generate boss challenge" });
  }
});

router.post("/boss/submit", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = SubmitBossChallengeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { score, totalQuestions, timeMs } = parsed.data;
  const percentage = totalQuestions > 0 ? (score / totalQuestions) * 100 : 0;
  const xpEarned = Math.floor(percentage * 5);

  const newTotalXp = user.totalXp + xpEarned;
  const newLevel = Math.floor(Math.sqrt(newTotalXp / 100)) + 1;

  await db.update(usersTable)
    .set({ totalXp: newTotalXp, level: newLevel })
    .where(eq(usersTable.id, user.id));

  const [result] = await db.insert(bossResultsTable).values({
    userId: user.id,
    username: user.username,
    score,
    totalQuestions,
    percentage,
    timeMs,
    xpEarned,
  }).returning();

  const allResults = await db
    .select()
    .from(bossResultsTable)
    .orderBy(sql`percentage desc, time_ms asc`);

  const rank = allResults.findIndex(r => r.id === result.id) + 1;

  res.status(201).json({
    id: result.id,
    userId: result.userId,
    score: result.score,
    totalQuestions: result.totalQuestions,
    percentage: result.percentage,
    timeMs: result.timeMs,
    xpEarned: result.xpEarned,
    rank,
    completedAt: result.completedAt.toISOString(),
  });
});

export default router;
