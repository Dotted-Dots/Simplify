import { Router, type IRouter } from "express";
import { groq, MODEL, SAFETY_GUARD } from "../lib/groq";
import { GenerateQuestionsBody, GetHintBody } from "@workspace/api-zod";
import { getUserFromRequest } from "./auth";

const router: IRouter = Router();

router.post("/questions/generate", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = GenerateQuestionsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { topic, level = 1, count = 5 } = parsed.data;

  const levelDescription =
    level === 1 ? "foundational concepts" :
    level === 2 ? "deeper understanding and common misconceptions" :
    "advanced reasoning and cross-topic connections";

  const prompt = `${SAFETY_GUARD}

Generate exactly ${count} Visual Logic Puzzle questions for Year 10 students studying: "${topic}"
Difficulty level: ${level} (focus on ${levelDescription})

QUESTION DESIGN RULES:
- NEVER ask students to just calculate a number. Make them REASON and VISUALISE.
- Questions should feel like detective puzzles or thought experiments
- Use scenarios like: "Imagine you can see...", "A scientist notices...", "If you could zoom in...", "What would happen if..."
- Make wrong answers plausible but subtly incorrect in an interesting way
- The explanation should reveal WHY the correct answer makes sense, not just state it

ACCURACY — THIS IS CRITICAL, DO NOT SKIP:
Step 1: Write your question and all 4 options.
Step 2: Determine which option is SCIENTIFICALLY CORRECT based on established Year 10 curriculum facts.
Step 3: Set "correctIndex" to the array index (0, 1, 2, or 3) of that correct option.
Step 4: VERIFY — re-read the option at your chosen correctIndex and confirm it is genuinely correct. If not, fix it before outputting.
Common mistake to avoid: do NOT place a true statement as a distractor and then set correctIndex to a wrong option.

Return ONLY valid JSON in this exact format, no other text:
{
  "questions": [
    {
      "id": "q_${Date.now()}_0",
      "topic": "${topic}",
      "questionText": "The visual logic puzzle question text here",
      "options": ["Option A text", "Option B text", "Option C text", "Option D text"],
      "correctIndex": 0,
      "explanation": "Witty, engaging explanation of why this is correct",
      "difficulty": ${level}
    }
  ]
}

Replace the id suffix (0, 1, 2...) for each question sequentially. Generate exactly ${count} questions.`;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
      max_tokens: 4096,
      response_format: { type: "json_object" },
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    const parsed2 = JSON.parse(raw);

    res.json({ questions: parsed2.questions ?? [], topic, level });
  } catch (err) {
    req.log.error({ err }, "Error generating questions");
    res.status(500).json({ error: "Failed to generate questions" });
  }
});

router.post("/questions/hint", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const parsed = GetHintBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { questionText, topic, selectedAnswer } = parsed.data;

  const prompt = `${SAFETY_GUARD}

A Year 10 student got this question wrong and needs a hint.
Topic: ${topic}
Question: ${questionText}
Their wrong answer: ${selectedAnswer}

Give them a witty, encouraging hint that:
1. Does NOT reveal the answer
2. Points out what's wrong with their thinking in a fun way
3. Gives them a mental image or analogy to reconsider
4. Is max 2-3 sentences
5. Sounds like a cool teacher, not a textbook
6. Starts with a phrase like "Nice try, but...", "Almost! Think about...", "Here's a clue...", "Interesting choice! Consider..."

Return ONLY valid JSON: {"hint": "your hint text here"}`;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.9,
      max_tokens: 256,
      response_format: { type: "json_object" },
    });

    const raw = response.choices[0]?.message?.content ?? '{"hint": "Think again!"}';
    const parsed2 = JSON.parse(raw);
    res.json({ hint: parsed2.hint ?? "Think carefully about the core concept here!" });
  } catch (err) {
    req.log.error({ err }, "Error generating hint");
    res.json({ hint: "Almost there! Re-read the question and focus on the key relationship." });
  }
});

export default router;
