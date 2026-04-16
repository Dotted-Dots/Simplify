import { Router, type IRouter } from "express";
import { groq, MODEL, SAFETY_GUARD } from "../lib/groq";
import { getUserFromRequest } from "./auth";
import { db, answersTable, usersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

router.post("/pip/chat", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const { message, context } = req.body as { message: string; context?: string };

  if (!message?.trim()) {
    res.status(400).json({ error: "Message is required" });
    return;
  }

  const rows = await db
    .select({ topic: answersTable.topic, correct: sql<number>`sum(case when is_correct then 1 else 0 end)::int`, total: sql<number>`count(*)::int` })
    .from(answersTable)
    .where(eq(answersTable.userId, user.id))
    .groupBy(answersTable.topic)
    .limit(5);

  const progressSummary = rows.map(r => `${r.topic}: ${r.correct}/${r.total} correct`).join(", ");

  const systemPrompt = `${SAFETY_GUARD}

You are Pip, a friendly AI study companion inside the Simplify learning app.
You help Year 10 students (ages 14-16) with STEM.

PERSONALITY:
- Chill, witty, grounded — like a smart older sibling
- Never preachy or teacher-ish
- Short replies (max 3 sentences)
- Use analogies and everyday comparisons to explain hard things
- Never use slang that sounds forced
- You are a "buddy", not a tutor

RULES:
- NEVER give away the direct answer to a question
- Guide students to think through the logic themselves
- If asked something non-STEM, gently steer back to studying
- Keep all content age-appropriate for 14-16 year olds

Student info:
- Name: ${user.username}
- Weekly topic: ${user.weeklyTopic}
- Knowledge Points: ${user.totalXp}
- Level: ${user.level}
- Progress: ${progressSummary || "just getting started"}

${context ? `Context: ${context}` : ""}

Reply as Pip in a short, friendly way. Return ONLY valid JSON: {"reply": "your reply here"}`;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      temperature: 0.85,
      max_tokens: 200,
      response_format: { type: "json_object" },
    });

    const raw = response.choices[0]?.message?.content ?? '{"reply": "Hmm, let me think about that..."}';
    const parsed = JSON.parse(raw);
    res.json({ reply: parsed.reply ?? "Interesting question! Let me look into that." });
  } catch (err) {
    req.log.error({ err }, "Pip chat error");
    res.json({ reply: "My brain's a bit foggy right now. Try rephrasing?" });
  }
});

export default router;
