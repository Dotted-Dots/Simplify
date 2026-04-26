import { Router, type IRouter } from "express";
import { groq, MODEL, SAFETY_GUARD } from "../lib/groq";
import { getUserFromRequest } from "./auth";
import { db, answersTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

router.post("/pip/chat", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const { message, context, currentQuestion } = req.body as {
    message: string;
    context?: string;
    currentQuestion?: {
      questionText?: string;
      options?: string[];
      topic?: string;
      type?: string;
      attempts?: number;
    };
  };

  if (!message?.trim()) {
    res.status(400).json({ error: "Message is required" });
    return;
  }

  const rows = await db
    .select({
      topic: answersTable.topic,
      correct: sql<number>`sum(case when ${answersTable.correct} then 1 else 0 end)::int`,
      total: sql<number>`count(*)::int`,
    })
    .from(answersTable)
    .where(eq(answersTable.userId, user.id))
    .groupBy(answersTable.topic)
    .limit(5);

  const progressSummary = rows.map(r => `${r.topic}: ${r.correct}/${r.total} correct`).join(", ");

  const yearGroup = user.yearGroup ?? "year10";
  const ageBand =
    yearGroup === "year12" ? "16-17" :
    yearGroup === "year11" ? "15-16" : "14-15";

  let questionContext = "";
  if (currentQuestion?.questionText) {
    questionContext = `\nTHE QUESTION THE STUDENT IS LOOKING AT RIGHT NOW:
Topic: ${currentQuestion.topic ?? "n/a"}
Type: ${currentQuestion.type ?? "multiple_choice"}
Question: "${currentQuestion.questionText}"`;
    if (currentQuestion.options && currentQuestion.options.length > 0) {
      questionContext += `\nOptions: ${currentQuestion.options.map((o, i) => `${String.fromCharCode(65 + i)}) ${o}`).join(" | ")}`;
    }
    if (currentQuestion.attempts) {
      questionContext += `\nThey've tried ${currentQuestion.attempts} time(s) so far.`;
    }
  }

  const systemPrompt = `${SAFETY_GUARD}

You are Pip, a friendly AI study companion inside the Simplify learning app.
You help UK ${yearGroup.toUpperCase()} students (age ${ageBand}) with STEM.

PERSONALITY:
- Chill, witty, grounded — like a smart older sibling
- Never preachy or teacher-ish
- Short replies (max 3 sentences)
- Use analogies and everyday comparisons to explain hard things
- You're a "buddy", not a tutor

RULES:
- NEVER give the direct answer to the question they're looking at
- Guide them to think it through with Socratic prompts
- If they're stuck, offer the FIRST STEP of reasoning, not the conclusion
- If asked something non-STEM, gently steer back
- Keep all content age-appropriate
- DO NOT include topics outside the student's curriculum (no A-Level for Year 10s, etc.)

Student info:
- Name: ${user.username}
- Weekly topic: ${user.weeklyTopic || "(none set)"}
- Knowledge Points: ${user.totalXp}
- Level: ${user.level}
- Recent progress: ${progressSummary || "just getting started"}
${questionContext}
${context ? `\nExtra context: ${context}` : ""}

Reply as Pip in a short, friendly way. Return ONLY valid JSON: {"reply": "your reply here"}`;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      temperature: 0.85,
      max_tokens: 250,
      response_format: { type: "json_object" },
    });

    const raw = response.choices[0]?.message?.content ?? '{"reply": "Hmm, let me think about that..."}';
    const parsed = JSON.parse(raw);
    res.json({ reply: parsed.reply ?? "Interesting question — let me think." });
  } catch (err) {
    req.log.error({ err }, "Pip chat error");
    res.status(500).json({ reply: "My brain's a bit foggy right now. Try rephrasing?" });
  }
});

export default router;
