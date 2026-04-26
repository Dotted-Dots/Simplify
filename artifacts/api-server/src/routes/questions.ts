import { Router, type IRouter } from "express";
import { z } from "zod";
import { groq, MODEL, SAFETY_GUARD } from "../lib/groq";
import { GenerateQuestionsBody, GetHintBody } from "@workspace/api-zod";
import { getUserFromRequest } from "./auth";

const router: IRouter = Router();

function difficultyForYear(yearGroup: string, level: number): string {
  if (yearGroup === "year12") {
    return level === 1 ? "A-Level introductory" : level === 2 ? "A-Level core" : "A-Level advanced";
  }
  if (yearGroup === "year11") {
    return level === 1 ? "GCSE foundational" : level === 2 ? "GCSE higher tier core" : "GCSE higher-tier extension";
  }
  // year10 default
  return level === 1 ? "GCSE Year 10 basics" : level === 2 ? "GCSE Year 10 standard" : "GCSE Year 10 challenge";
}

function curriculumScopeForYear(yearGroup: string): string {
  if (yearGroup === "year12") {
    return "A-Level / Year 12 UK curriculum (calculus, mechanics, organic chemistry mechanisms, biochem pathways).";
  }
  if (yearGroup === "year11") {
    return "GCSE Year 11 (full GCSE syllabus including higher-tier topics; final exam preparation level).";
  }
  return "GCSE Year 10 (UK National Curriculum age 14-15). Avoid A-Level concepts. Stick to: basic algebra, intro forces, simple chemistry (atoms, ions, bonding basics), cell biology, intro waves. Skip: calculus, organic mechanisms, advanced electromagnetism, biochem pathways.";
}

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
  const yearGroup = user.yearGroup ?? "year10";
  const ageStr = user.age ? `age ${user.age}` : (yearGroup === "year11" ? "age 15-16" : yearGroup === "year12" ? "age 16-17" : "age 14-15");
  const levelDescription = difficultyForYear(yearGroup, level);
  const curriculumScope = curriculumScopeForYear(yearGroup);

  const prompt = `${SAFETY_GUARD}

Generate exactly ${count} STEM puzzle questions for a UK student studying: "${topic}"
Student profile: ${yearGroup.toUpperCase()} (${ageStr})
Curriculum scope: ${curriculumScope}
Difficulty: ${levelDescription}

QUESTION DESIGN:
- Make the student REASON and VISUALISE — never pure number-crunching
- Frame as detective puzzles or thought experiments
- Mix question TYPES: about 70% multiple-choice ("type": "multiple_choice"), 30% short-answer ("type": "text_input" — single word or short phrase the student types)
- Wrong distractors should be plausible but subtly wrong in interesting ways
- The explanation reveals WHY, not just what

ACCURACY (CRITICAL — DO NOT SKIP):
Step 1: Write the question and either 4 options or expected answer.
Step 2: Identify the SCIENTIFICALLY CORRECT answer based on established UK curriculum facts.
Step 3a (multiple_choice): Set "correctIndex" to the index (0-3) of the correct option.
Step 3b (text_input): Provide "correctAnswer" (the canonical answer) and "acceptableAnswers" (1-4 case-insensitive variants the student might type — e.g. "anode", "the anode", "a positive electrode").
Step 4: VERIFY — re-read your chosen answer against your question. If wrong, fix BEFORE outputting.
Avoid these mistakes: do NOT mark a true distractor as wrong; do NOT include topics outside the student's curriculum scope.

OPTIONAL DIAGRAM:
If the question would benefit from a visual aid, include a "diagram" field. Allowed types:
- "atom": { "type": "atom", "protons": <int>, "neutrons": <int>, "shells": [<int>, ...], "label": "<element symbol>" }
- "wave": { "type": "wave", "amplitude": <0.3-1.0>, "wavelength": <0.3-1.5>, "label": "<text>" }
- "forces": { "type": "forces", "forces": [{"label": "<text>", "angle": <0-360>, "magnitude": <0.3-1.0>, "color": "<purple|cyan|pink|amber|mint|coral>"}] }
- "molecule": { "type": "molecule", "atoms": [{"el": "<symbol>", "x": <0-100>, "y": <0-100>}], "bonds": [[<i>, <j>, "single|double|triple"]] }
Only include "diagram" when it genuinely helps. Most questions don't need one.

OUTPUT — return ONLY valid JSON, no other text:
{
  "questions": [
    {
      "id": "q_${Date.now()}_0",
      "topic": "${topic}",
      "type": "multiple_choice",
      "questionText": "...",
      "options": ["A", "B", "C", "D"],
      "correctIndex": 0,
      "correctAnswer": null,
      "acceptableAnswers": null,
      "explanation": "Witty engaging WHY explanation",
      "difficulty": ${level},
      "diagram": null
    }
  ]
}

For text_input questions, set "options" to [], "correctIndex" to -1, fill in "correctAnswer" and "acceptableAnswers".
Generate exactly ${count} questions, increment id suffix sequentially.`;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.35,
      max_tokens: 5000,
      response_format: { type: "json_object" },
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    const parsedJson = JSON.parse(raw);
    const questions = (parsedJson.questions ?? []).map((q: any, i: number) => ({
      id: q.id ?? `q_${Date.now()}_${i}`,
      topic: q.topic ?? topic,
      type: q.type === "text_input" ? "text_input" : "multiple_choice",
      questionText: q.questionText ?? "",
      options: Array.isArray(q.options) ? q.options : [],
      correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : -1,
      correctAnswer: q.correctAnswer ?? null,
      acceptableAnswers: Array.isArray(q.acceptableAnswers) ? q.acceptableAnswers : null,
      explanation: q.explanation ?? "",
      difficulty: q.difficulty ?? level,
      diagram: q.diagram ?? null,
    }));

    res.json({ questions, topic, level });
  } catch (err) {
    req.log.error({ err }, "Error generating questions");
    res.status(500).json({ error: "Failed to generate questions" });
  }
});

// Verify a free-text answer using AI judging
const VerifyTextBody = z.object({
  questionText: z.string(),
  topic: z.string(),
  expectedAnswer: z.string(),
  acceptableAnswers: z.array(z.string()).nullable().optional(),
  userAnswer: z.string(),
});

router.post("/questions/verify-text", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const parsed = VerifyTextBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { questionText, expectedAnswer, acceptableAnswers, userAnswer, topic } = parsed.data;
  const userClean = userAnswer.trim().toLowerCase();

  // Quick path: case-insensitive match against acceptable answers
  if (userClean.length === 0) {
    res.json({ correct: false, feedback: "You didn't enter anything." });
    return;
  }
  const candidates = [expectedAnswer, ...(acceptableAnswers ?? [])].map(s => s.trim().toLowerCase());
  if (candidates.some(c => c === userClean || c.includes(userClean) || userClean.includes(c))) {
    res.json({ correct: true, feedback: "Spot on." });
    return;
  }

  // AI judges semantic equivalence
  try {
    const prompt = `Question: "${questionText}"
Topic: ${topic}
Canonical correct answer: "${expectedAnswer}"
Student's answer: "${userAnswer}"

Is the student's answer semantically equivalent to the canonical answer (allowing for minor spelling/phrasing differences, but rejecting wrong concepts)? Be strict on factual correctness, lenient on phrasing.

Return ONLY valid JSON: {"correct": true|false, "feedback": "one short sentence"}`;
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
      max_tokens: 150,
      response_format: { type: "json_object" },
    });
    const raw = response.choices[0]?.message?.content ?? '{"correct": false, "feedback": "Try again."}';
    const result = JSON.parse(raw);
    res.json({
      correct: !!result.correct,
      feedback: result.feedback ?? (result.correct ? "Nice." : "Not quite."),
    });
  } catch (err) {
    req.log.error({ err }, "Verify-text error");
    res.json({ correct: false, feedback: "Couldn't verify — try again." });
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

A UK student got this question wrong and needs a hint.
Topic: ${topic}
Question: ${questionText}
Their wrong answer: ${selectedAnswer}

Give a witty, encouraging hint that:
1. Does NOT reveal the answer
2. Points out what's off about their thinking
3. Gives a mental image or analogy
4. Max 2 sentences
5. Sounds like a chill older sibling

Return ONLY valid JSON: {"hint": "..."}`;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.85,
      max_tokens: 220,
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
