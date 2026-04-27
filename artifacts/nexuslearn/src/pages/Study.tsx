import { useState, useEffect, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  useGetCurrentUser,
  useGenerateQuestions,
  useRecordAnswer,
  getGetUserProgressQueryKey,
  getGetTopicHistoryQueryKey,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { isLoggedIn } from "@/lib/auth";
import { useAudio } from "@/hooks/use-audio";
import { ChevronRight, Home, Send, HelpCircle, Sparkles, Check, X, RotateCw } from "lucide-react";
import { PipAvatar } from "@/components/Pip";
import Diagram, { type DiagramData } from "@/components/Diagram";

type Question = {
  id: string;
  topic: string;
  type?: "multiple_choice" | "text_input";
  questionText: string;
  options: string[];
  correctIndex: number;
  correctAnswer?: string | null;
  acceptableAnswers?: string[] | null;
  explanation: string;
  difficulty: number;
  diagram?: DiagramData | null;
};

const PIP_CONTEXT_KEY = "pip_current_question";
const QUESTION_COUNT = 15;

const SUBJECT_THEMES = {
  chemistry: { name: "Chemistry", emoji: "⚗️", from: "hsl(270 80% 65%)", to: "hsl(290 70% 60%)", accent: "168,85,247", soft: "rgba(168,85,247,0.18)" },
  physics:   { name: "Physics",   emoji: "⚡", from: "hsl(191 85% 55%)", to: "hsl(220 70% 60%)", accent: "20,178,220",  soft: "rgba(20,178,220,0.18)" },
  biology:   { name: "Biology",   emoji: "🧬", from: "hsl(158 60% 55%)", to: "hsl(180 50% 50%)", accent: "91,212,156",  soft: "rgba(91,212,156,0.18)" },
  math:      { name: "Maths",     emoji: "📐", from: "hsl(38 90% 60%)",  to: "hsl(15 85% 60%)",  accent: "245,158,11",  soft: "rgba(245,158,11,0.18)" },
  english:   { name: "English",   emoji: "📖", from: "hsl(330 75% 65%)", to: "hsl(280 75% 65%)", accent: "236,72,153",  soft: "rgba(236,72,153,0.18)" },
  general:   { name: "STEM",      emoji: "✨", from: "hsl(320 80% 65%)", to: "hsl(270 80% 65%)", accent: "236,72,153",  soft: "rgba(236,72,153,0.18)" },
} as const;

function detectSubject(topic: string): keyof typeof SUBJECT_THEMES {
  const t = topic.toLowerCase();
  if (t.startsWith("english language") || t.startsWith("english literature")) return "english";
  if (/(ionic|atom|chemistry|bond|reaction|periodic|acid|electron|molecule|element|compound|alkali|halogen)/.test(t)) return "chemistry";
  if (/(force|wave|physics|circuit|electric|gravity|motion|energy|magnet|light|optics|mechanic|momentum|velocity)/.test(t)) return "physics";
  if (/(cell|biology|genetic|photo|enzyme|organ|dna|evolution|ecosystem|respiration|protein|mitosis|membrane)/.test(t)) return "biology";
  if (/(quadratic|trig|math|algebra|calc|geometry|equation|graph|fraction|number|stat|vector|matrix)/.test(t)) return "math";
  return "general";
}

async function askPipSocratic(questionText: string, topic: string, wrongAnswer: string, attemptNum: number): Promise<string> {
  const token = localStorage.getItem("nexuslearn_token");
  const message = `I answered "${wrongAnswer}" but I think it's wrong. This is attempt ${attemptNum}/3. Don't tell me the answer.`;
  try {
    const res = await fetch("/api/pip/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({
        message,
        currentQuestion: { questionText, topic, attempts: attemptNum },
      }),
    });
    const data = await res.json();
    return data.reply ?? "Think about the core principle here...";
  } catch {
    return "Think carefully about the underlying concept.";
  }
}

async function verifyTextAnswer(q: Question, userAnswer: string): Promise<{ correct: boolean; feedback: string }> {
  const token = localStorage.getItem("nexuslearn_token");
  try {
    const res = await fetch("/api/questions/verify-text", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({
        questionText: q.questionText,
        topic: q.topic,
        expectedAnswer: q.correctAnswer ?? "",
        acceptableAnswers: q.acceptableAnswers ?? [],
        userAnswer,
      }),
    });
    return await res.json();
  } catch {
    return { correct: false, feedback: "Couldn't verify — try again." };
  }
}

export default function Study() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { playSound } = useAudio();

  const urlTopic = useMemo(() => new URLSearchParams(window.location.search).get("topic"), []);

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const { data: user } = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey() } });

  const studyTopic = urlTopic || user?.weeklyTopic || "";
  const subject = detectSubject(studyTopic);
  const theme = SUBJECT_THEMES[subject];

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [usedIndices, setUsedIndices] = useState<number[]>([]);
  const [answered, setAnswered] = useState(false);
  const [correct, setCorrect] = useState(false);
  const [pipMsg, setPipMsg] = useState<string | null>(null);
  const [pipLoading, setPipLoading] = useState(false);
  const [breakdownMode, setBreakdownMode] = useState(false);
  const [askInput, setAskInput] = useState("");
  const [askLoading, setAskLoading] = useState(false);
  const [pipReply, setPipReply] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [kpGained, setKpGained] = useState(0);
  const [done, setDone] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const [textAnswer, setTextAnswer] = useState("");
  const [submittingText, setSubmittingText] = useState(false);
  const [textFeedback, setTextFeedback] = useState<string | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const generatedRef = useRef(false);

  const generateMutation = useGenerateQuestions({
    mutation: {
      onSuccess(data) {
        setQuestions(data.questions as Question[]);
        startTimeRef.current = Date.now();
      },
    },
  });

  const recordMutation = useRecordAnswer({
    mutation: {
      onSuccess(data) { setKpGained(p => p + data.xpEarned); },
    },
  });

  useEffect(() => {
    if (studyTopic && !generatedRef.current) {
      generatedRef.current = true;
      generateMutation.mutate({ data: { topic: studyTopic, level: 1, count: QUESTION_COUNT } });
    }
  }, [studyTopic]);

  const current = questions[currentIdx];

  useEffect(() => {
    if (!current) return;
    try {
      localStorage.setItem(PIP_CONTEXT_KEY, JSON.stringify({
        questionText: current.questionText,
        options: current.options,
        topic: current.topic,
        type: current.type ?? "multiple_choice",
        attempts,
      }));
    } catch {}
    return () => {};
  }, [current?.id, attempts]);

  useEffect(() => {
    return () => { try { localStorage.removeItem(PIP_CONTEXT_KEY); } catch {} };
  }, []);

  async function handleSelect(idx: number) {
    if (answered || usedIndices.includes(idx)) return;
    setUsedIndices(p => [...p, idx]);
    const isCorrect = idx === current.correctIndex;

    if (isCorrect) {
      playSound("correct");
      setCorrect(true);
      setAnswered(true);
      setAttempts(a => a + 1);
      const timeMs = Date.now() - startTimeRef.current;
      recordMutation.mutate({ data: { questionId: current.id, topic: current.topic, correct: true, timeMs, difficulty: current.difficulty } });
      setScore(s => s + 1);
      setPipMsg("Nice — you got it.");
      window.dispatchEvent(new CustomEvent("pip:celebrate"));
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      playSound("wrong");

      if (newAttempts >= 3) {
        setAnswered(true);
        setCorrect(false);
        setBreakdownMode(true);
        const timeMs = Date.now() - startTimeRef.current;
        recordMutation.mutate({ data: { questionId: current.id, topic: current.topic, correct: false, timeMs, difficulty: current.difficulty } });
        setPipMsg(null);
      } else {
        setPipLoading(true);
        const hint = await askPipSocratic(current.questionText, current.topic, current.options[idx], newAttempts);
        setPipLoading(false);
        setPipMsg(hint);
      }
    }
  }

  async function handleSubmitText() {
    if (!current || answered || submittingText) return;
    const a = textAnswer.trim();
    if (!a) return;
    setSubmittingText(true);
    setTextFeedback(null);
    const { correct: isCorrect, feedback } = await verifyTextAnswer(current, a);
    setSubmittingText(false);
    setTextFeedback(feedback);

    if (isCorrect) {
      playSound("correct");
      setCorrect(true);
      setAnswered(true);
      const timeMs = Date.now() - startTimeRef.current;
      recordMutation.mutate({ data: { questionId: current.id, topic: current.topic, correct: true, timeMs, difficulty: current.difficulty } });
      setScore(s => s + 1);
      setPipMsg(feedback || "Spot on.");
      window.dispatchEvent(new CustomEvent("pip:celebrate"));
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      playSound("wrong");
      if (newAttempts >= 3) {
        setAnswered(true);
        setCorrect(false);
        setBreakdownMode(true);
        const timeMs = Date.now() - startTimeRef.current;
        recordMutation.mutate({ data: { questionId: current.id, topic: current.topic, correct: false, timeMs, difficulty: current.difficulty } });
      } else {
        setPipLoading(true);
        const hint = await askPipSocratic(current.questionText, current.topic, a, newAttempts);
        setPipLoading(false);
        setPipMsg(hint);
      }
    }
  }

  async function handleAskPip() {
    if (!askInput.trim() || askLoading) return;
    const q = askInput.trim();
    setAskInput("");
    setAskLoading(true);
    const token = localStorage.getItem("nexuslearn_token");
    try {
      const res = await fetch("/api/pip/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          message: q,
          currentQuestion: {
            questionText: current?.questionText,
            options: current?.options,
            topic: current?.topic,
            type: current?.type ?? "multiple_choice",
            attempts,
          },
        }),
      });
      const data = await res.json();
      setPipReply(data.reply ?? "Hmm, let me think...");
    } catch {
      setPipReply("Connection issue. Try again.");
    }
    setAskLoading(false);
  }

  function handleNext() {
    setAttempts(0);
    setUsedIndices([]);
    setAnswered(false);
    setCorrect(false);
    setBreakdownMode(false);
    setPipMsg(null);
    setPipReply(null);
    setAskInput("");
    setShowWhy(false);
    setTextAnswer("");
    setTextFeedback(null);
    startTimeRef.current = Date.now();
    if (currentIdx + 1 >= questions.length) {
      queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetTopicHistoryQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() });
      setDone(true);
    } else {
      setCurrentIdx(i => i + 1);
    }
  }

  function replayTopic() {
    generatedRef.current = false;
    setQuestions([]);
    setCurrentIdx(0);
    setScore(0);
    setDone(false);
    setKpGained(0);
    setShowWhy(false);
    setTextAnswer("");
    setTextFeedback(null);
    generatedRef.current = true;
    generateMutation.mutate({ data: { topic: studyTopic, level: 1, count: QUESTION_COUNT } });
  }

  // ----- Reusable backdrop -----
  const PageShell = ({ children }: { children: React.ReactNode }) => (
    <div className="min-h-screen relative overflow-hidden" style={{ background: "#0d0a18" }}>
      <div className="fixed inset-0 pointer-events-none">
        <motion.div
          animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-20 -left-20 w-96 h-96 rounded-full"
          style={{ background: `radial-gradient(circle, rgba(${theme.accent},0.22) 0%, transparent 70%)`, filter: "blur(60px)" }}
        />
        <motion.div
          animate={{ x: [0, -30, 0], y: [0, 25, 0] }}
          transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-40 -right-20 w-96 h-96 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(168,85,247,0.16) 0%, transparent 70%)", filter: "blur(60px)" }}
        />
        <motion.div
          animate={{ x: [0, 20, 0], y: [0, -15, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-0 left-1/3 w-80 h-80 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(20,178,220,0.12) 0%, transparent 70%)", filter: "blur(60px)" }}
        />
      </div>
      <div className="relative z-10">{children}</div>
    </div>
  );

  // ----- Edge cases -----
  if (!studyTopic) {
    return (
      <PageShell>
        <div className="min-h-screen flex items-center justify-center px-6">
          <div className="text-center">
            <div className="text-5xl mb-4">🎯</div>
            <p className="text-base mb-5" style={{ color: "hsl(220 14% 80%)" }}>No topic selected.</p>
            <button onClick={() => navigate("/library")}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold"
              style={{ background: "linear-gradient(135deg, hsl(270 80% 60%), hsl(191 85% 55%))", color: "white", boxShadow: "0 6px 20px rgba(168,85,247,0.3)" }}>
              ← Pick a topic
            </button>
          </div>
        </div>
      </PageShell>
    );
  }

  if (generateMutation.isPending || (questions.length === 0 && !generateMutation.isError)) {
    return (
      <PageShell>
        <div className="min-h-screen flex flex-col items-center justify-center gap-5 px-6">
          <div className="relative w-20 h-20">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 rounded-full border-2 border-transparent"
              style={{ borderTopColor: theme.from, borderRightColor: theme.to }}
            />
            <motion.div
              animate={{ rotate: -360 }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              className="absolute inset-2 rounded-full border-2 border-transparent"
              style={{ borderBottomColor: "hsl(168 85% 60%)", borderLeftColor: "hsl(320 80% 65%)" }}
            />
            <div className="absolute inset-0 flex items-center justify-center text-2xl">{theme.emoji}</div>
          </div>
          <div className="text-center">
            <p className="text-xs tracking-[0.3em] font-semibold mb-2" style={{ color: `rgba(${theme.accent},0.9)` }}>
              GENERATING {QUESTION_COUNT} PUZZLES
            </p>
            <p className="text-base font-semibold" style={{ color: "hsl(220 14% 88%)" }}>{studyTopic}</p>
            <p className="text-xs mt-1" style={{ color: "hsl(240 5% 50%)" }}>{theme.name} · tailored to your level</p>
          </div>
        </div>
      </PageShell>
    );
  }

  if (generateMutation.isError) {
    return (
      <PageShell>
        <div className="min-h-screen flex items-center justify-center px-6">
          <div className="text-center max-w-sm">
            <div className="text-5xl mb-4">😬</div>
            <p className="text-base mb-2 font-semibold" style={{ color: "hsl(0 72% 70%)" }}>Couldn't generate questions.</p>
            <p className="text-xs mb-5" style={{ color: "hsl(240 5% 55%)" }}>Probably a brief network blip. Give it another shot.</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => navigate("/dashboard")}
                className="px-4 py-2.5 rounded-xl text-sm"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(220 14% 75%)" }}>
                Dashboard
              </button>
              <button onClick={replayTopic}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2"
                style={{ background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`, color: "white", boxShadow: `0 6px 20px rgba(${theme.accent},0.3)` }}>
                <RotateCw size={14} /> Retry
              </button>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  // ----- Done screen -----
  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    const ribbon = pct >= 80 ? "Crushed it" : pct >= 50 ? "Solid effort" : "Keep going";
    const ribbonColor = pct >= 80
      ? "linear-gradient(135deg, hsl(158 60% 55%), hsl(191 85% 60%))"
      : pct >= 50
      ? "linear-gradient(135deg, hsl(38 90% 60%), hsl(15 85% 65%))"
      : "linear-gradient(135deg, hsl(0 72% 58%), hsl(15 85% 60%))";

    return (
      <PageShell>
        <div className="min-h-screen flex items-center justify-center px-5 py-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 220, damping: 22 }}
            className="w-full max-w-md"
          >
            <div className="rounded-3xl p-7 text-center relative overflow-hidden"
              style={{
                background: "rgba(20,15,35,0.7)",
                backdropFilter: "blur(24px)",
                WebkitBackdropFilter: "blur(24px)",
                border: `1px solid rgba(${theme.accent},0.25)`,
                boxShadow: `0 12px 48px rgba(0,0,0,0.4), 0 0 60px rgba(${theme.accent},0.1)`,
              }}
            >
              <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-40"
                style={{ background: `radial-gradient(circle, ${theme.from}, transparent 70%)` }} />
              <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full opacity-30"
                style={{ background: `radial-gradient(circle, ${theme.to}, transparent 70%)` }} />

              <div className="relative z-10">
                <motion.div
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.15 }}
                  className="inline-block"
                >
                  <PipAvatar size={72} mode={pct >= 80 ? "happy" : "idle"} />
                </motion.div>
                <p className="text-[10px] tracking-[0.3em] font-bold mt-4 mb-1" style={{ color: `rgba(${theme.accent},0.9)` }}>
                  {ribbon.toUpperCase()}
                </p>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="text-6xl font-bold mb-2"
                  style={{
                    background: ribbonColor,
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    letterSpacing: "-0.04em",
                  }}
                >
                  {pct}%
                </motion.div>
                <p className="text-sm font-medium" style={{ color: "hsl(220 14% 78%)" }}>
                  {score} <span style={{ color: "hsl(240 5% 50%)" }}>of</span> {questions.length} correct
                </p>

                <div className="grid grid-cols-2 gap-2.5 mt-6 mb-6">
                  <div className="rounded-2xl p-3.5"
                    style={{ background: `rgba(${theme.accent},0.08)`, border: `1px solid rgba(${theme.accent},0.2)` }}>
                    <div className="text-[10px] uppercase tracking-widest font-semibold mb-1" style={{ color: `rgba(${theme.accent},0.85)` }}>KP earned</div>
                    <div className="text-2xl font-bold" style={{ color: "hsl(220 14% 92%)" }}>+{kpGained}</div>
                  </div>
                  <div className="rounded-2xl p-3.5"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
                    <div className="text-[10px] uppercase tracking-widest font-semibold mb-1" style={{ color: "hsl(240 5% 55%)" }}>Topic</div>
                    <div className="text-sm font-semibold truncate" style={{ color: "hsl(220 14% 88%)" }}>{theme.emoji} {studyTopic}</div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button onClick={() => navigate("/dashboard")}
                    className="flex-1 py-3 rounded-xl text-sm font-medium transition-all"
                    style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(220 14% 78%)" }}>
                    Dashboard
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={replayTopic}
                    className="flex-1 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
                    style={{
                      background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`,
                      color: "white",
                      boxShadow: `0 8px 24px rgba(${theme.accent},0.4)`,
                    }}
                  >
                    <RotateCw size={14} /> Again
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </PageShell>
    );
  }

  if (!current) return null;
  const isTextInput = current.type === "text_input";
  const progressPct = ((currentIdx) / questions.length) * 100;

  return (
    <PageShell>
      {/* Top progress bar */}
      <div className="sticky top-0 z-30 backdrop-blur-xl"
        style={{ background: "rgba(13,10,24,0.7)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div className="h-1" style={{ background: "rgba(255,255,255,0.05)" }}>
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
            className="h-full"
            style={{ background: `linear-gradient(90deg, ${theme.from}, ${theme.to}, hsl(320 80% 65%))` }}
          />
        </div>

        <div className="flex items-center justify-between px-5 py-3.5">
          <button
            onClick={() => navigate("/dashboard")}
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(220 14% 75%)" }}
            data-testid="button-home"
          >
            <Home size={15} />
          </button>

          {/* Question dots */}
          <div className="flex items-center gap-1.5">
            {questions.map((_, i) => (
              <motion.div
                key={i}
                animate={{
                  scale: i === currentIdx ? 1.4 : 1,
                  opacity: i < currentIdx ? 0.5 : i === currentIdx ? 1 : 0.25,
                }}
                className="rounded-full"
                style={{
                  width: i === currentIdx ? 8 : 5,
                  height: i === currentIdx ? 8 : 5,
                  background: i < currentIdx
                    ? "hsl(158 60% 60%)"
                    : i === currentIdx
                    ? `linear-gradient(135deg, ${theme.from}, ${theme.to})`
                    : "rgba(255,255,255,0.3)",
                  boxShadow: i === currentIdx ? `0 0 8px rgba(${theme.accent},0.6)` : "none",
                }}
              />
            ))}
          </div>

          <div className="text-xs font-bold tabular-nums" style={{ color: "hsl(220 14% 80%)" }}>
            {currentIdx + 1}<span style={{ color: "hsl(240 5% 40%)" }}>/{questions.length}</span>
          </div>
        </div>
      </div>

      <div className="px-5 pt-5 pb-10 max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.32, ease: "easeOut" }}
          >
            {/* Subject + topic + attempts row */}
            <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold tracking-widest px-3 py-1.5 rounded-full flex items-center gap-1.5"
                  style={{
                    background: `linear-gradient(135deg, ${theme.soft}, rgba(${theme.accent},0.06))`,
                    color: `rgba(${theme.accent},1)`,
                    border: `1px solid rgba(${theme.accent},0.3)`,
                  }}>
                  <span className="text-sm">{theme.emoji}</span>
                  {theme.name.toUpperCase()}
                </span>
                <span className="text-[10px] font-semibold tracking-widest px-2.5 py-1.5 rounded-full"
                  style={{ background: "rgba(255,255,255,0.05)", color: "hsl(220 14% 70%)", border: "1px solid rgba(255,255,255,0.08)" }}>
                  {current.topic.toUpperCase()}
                </span>
                {isTextInput && (
                  <span className="text-[10px] font-bold tracking-widest px-2.5 py-1.5 rounded-full flex items-center gap-1"
                    style={{ background: "rgba(245,158,11,0.12)", color: "hsl(38 90% 65%)", border: "1px solid rgba(245,158,11,0.3)" }}>
                    <Sparkles size={10} /> TYPE-IN
                  </span>
                )}
              </div>
              {attempts > 0 && !answered && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-[10px] font-bold tracking-widest px-2.5 py-1.5 rounded-full"
                  style={{ background: "rgba(239,68,68,0.1)", color: "hsl(0 72% 70%)", border: "1px solid rgba(239,68,68,0.25)" }}
                >
                  ATTEMPT {attempts + 1}/3
                </motion.span>
              )}
            </div>

            {/* Question card */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-3xl p-6 mb-5 relative overflow-hidden"
              style={{
                background: "rgba(20,15,35,0.65)",
                backdropFilter: "blur(20px)",
                WebkitBackdropFilter: "blur(20px)",
                border: `1px solid rgba(${theme.accent},0.18)`,
                boxShadow: `0 8px 32px rgba(0,0,0,0.3), 0 0 40px rgba(${theme.accent},0.05)`,
              }}
            >
              <div className="absolute top-0 left-0 right-0 h-1"
                style={{ background: `linear-gradient(90deg, ${theme.from}, ${theme.to})` }} />
              <h2 className="text-lg sm:text-xl font-semibold leading-relaxed" style={{ color: "hsl(220 14% 92%)", letterSpacing: "-0.01em" }}>
                {current.questionText}
              </h2>

              {/* Diagram */}
              {current.diagram && (
                <div className="mt-4">
                  <Diagram data={current.diagram as DiagramData} />
                </div>
              )}
            </motion.div>

            {/* Multiple choice options */}
            {!isTextInput && (
              <div className="space-y-3 mb-5">
                {current.options.map((opt, i) => {
                  const isCorrectOpt = i === current.correctIndex;
                  const isUsed = usedIndices.includes(i);
                  let bg = "rgba(20,15,35,0.55)";
                  let border = "rgba(255,255,255,0.08)";
                  let textColor = "hsl(220 14% 88%)";
                  let badgeBg = "rgba(255,255,255,0.06)";
                  let badgeColor = "hsl(220 14% 70%)";
                  let icon: React.ReactNode = null;
                  let glow = "none";

                  if (answered && isCorrectOpt) {
                    bg = "rgba(91,212,156,0.12)";
                    border = "rgba(91,212,156,0.5)";
                    textColor = "hsl(158 60% 75%)";
                    badgeBg = "rgba(91,212,156,0.25)";
                    badgeColor = "hsl(158 60% 80%)";
                    icon = <Check size={16} strokeWidth={3} />;
                    glow = "0 0 24px rgba(91,212,156,0.25)";
                  } else if (isUsed && !isCorrectOpt) {
                    bg = "rgba(239,68,68,0.08)";
                    border = "rgba(239,68,68,0.3)";
                    textColor = "hsl(0 72% 75%)";
                    badgeBg = "rgba(239,68,68,0.15)";
                    badgeColor = "hsl(0 72% 75%)";
                    icon = <X size={16} strokeWidth={3} />;
                  } else if (answered && !isUsed) {
                    bg = "rgba(20,15,35,0.4)";
                    textColor = "hsl(240 5% 45%)";
                    badgeColor = "hsl(240 5% 40%)";
                  }

                  const disabled = answered || (isUsed && !isCorrectOpt);

                  return (
                    <motion.button
                      key={i}
                      onClick={() => handleSelect(i)}
                      disabled={disabled}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 + i * 0.04 }}
                      whileHover={!disabled ? { scale: 1.01, x: 4 } : {}}
                      whileTap={!disabled ? { scale: 0.99 } : {}}
                      className="w-full text-left rounded-2xl px-4 py-4 text-sm sm:text-base transition-all flex items-center gap-3.5 backdrop-blur-md"
                      style={{
                        background: bg,
                        border: `1px solid ${border}`,
                        color: textColor,
                        boxShadow: glow,
                      }}
                      data-testid={`option-${i}`}
                    >
                      <div className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center text-xs font-bold"
                        style={{ background: badgeBg, color: badgeColor, border: `1px solid ${border}` }}>
                        {icon ?? String.fromCharCode(65 + i)}
                      </div>
                      <span className="flex-1 leading-snug font-medium">{opt}</span>
                    </motion.button>
                  );
                })}
              </div>
            )}

            {/* Text input */}
            {isTextInput && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="mb-5"
              >
                <div className="rounded-2xl p-1.5 flex gap-2 backdrop-blur-md"
                  style={{
                    background: "rgba(20,15,35,0.55)",
                    border: `1px solid ${answered
                      ? (correct ? "rgba(91,212,156,0.5)" : "rgba(239,68,68,0.3)")
                      : `rgba(${theme.accent},0.3)`}`,
                    boxShadow: answered && correct ? "0 0 24px rgba(91,212,156,0.18)" : "none",
                  }}>
                  <input
                    type="text"
                    value={textAnswer}
                    onChange={e => setTextAnswer(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && !answered && handleSubmitText()}
                    placeholder="Type your answer..."
                    disabled={answered || submittingText}
                    className="flex-1 bg-transparent px-4 py-2.5 text-sm sm:text-base outline-none"
                    style={{
                      color: answered
                        ? (correct ? "hsl(158 60% 75%)" : "hsl(0 72% 70%)")
                        : "hsl(220 14% 92%)",
                    }}
                    data-testid="input-text-answer"
                  />
                  <motion.button
                    onClick={handleSubmitText}
                    disabled={answered || submittingText || !textAnswer.trim()}
                    whileHover={!answered && !submittingText && textAnswer.trim() ? { scale: 1.03 } : {}}
                    whileTap={!answered && !submittingText && textAnswer.trim() ? { scale: 0.97 } : {}}
                    className="px-5 rounded-xl font-semibold text-sm flex items-center gap-2 disabled:opacity-40"
                    style={{
                      background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`,
                      color: "white",
                      boxShadow: `0 4px 16px rgba(${theme.accent},0.35)`,
                    }}
                    data-testid="button-submit-text"
                  >
                    {submittingText
                      ? <motion.span animate={{ rotate: 360 }} transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}>⏳</motion.span>
                      : <>Submit <ChevronRight size={14} /></>}
                  </motion.button>
                </div>
                {answered && current.correctAnswer && (
                  <div className="mt-2.5 px-4 py-2 rounded-xl text-xs flex items-center gap-2"
                    style={{ background: "rgba(91,212,156,0.08)", border: "1px solid rgba(91,212,156,0.2)", color: "hsl(158 60% 75%)" }}>
                    <Check size={12} strokeWidth={3} />
                    Canonical answer: <span className="font-bold">{current.correctAnswer}</span>
                  </div>
                )}
                {textFeedback && !answered && (
                  <p className="text-xs mt-2 px-2" style={{ color: "hsl(0 72% 70%)" }}>{textFeedback}</p>
                )}
              </motion.div>
            )}

            {/* Dot hint card */}
            <AnimatePresence>
              {(pipMsg || pipLoading || breakdownMode) && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="rounded-2xl p-4 mb-3 flex gap-3 backdrop-blur-md"
                  style={{
                    background: breakdownMode ? "rgba(38,50,70,0.5)" : `rgba(${theme.accent},0.1)`,
                    border: breakdownMode ? "1px solid rgba(245,158,11,0.3)" : `1px solid rgba(${theme.accent},0.25)`,
                  }}
                >
                  <div className="shrink-0 mt-0.5"><PipAvatar size={36} mode={correct ? "happy" : "idle"} /></div>
                  <div className="flex-1 min-w-0">
                    {pipLoading && (
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-xs font-medium" style={{ color: `rgba(${theme.accent},0.9)` }}>Dot's thinking</span>
                        <motion.div className="flex gap-1">
                          {[0,1,2].map(i => (
                            <motion.div
                              key={i}
                              animate={{ y: [0, -3, 0] }}
                              transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.15 }}
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ background: `rgba(${theme.accent},1)` }}
                            />
                          ))}
                        </motion.div>
                      </div>
                    )}
                    {pipMsg && !pipLoading && (
                      <p className="text-sm leading-relaxed" style={{ color: "hsl(220 14% 88%)" }}>{pipMsg}</p>
                    )}
                    {breakdownMode && !pipMsg && (
                      <div>
                        <p className="text-[10px] font-bold tracking-widest mb-1.5" style={{ color: "hsl(38 90% 70%)" }}>BREAKDOWN MODE</p>
                        <p className="text-sm leading-relaxed" style={{ color: "hsl(220 14% 85%)" }}>
                          Three attempts used. Here's the explanation: {current.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* "Why?" button after correct */}
            <AnimatePresence>
              {answered && correct && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-3"
                >
                  <button
                    onClick={() => setShowWhy(w => !w)}
                    className="flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl transition-all"
                    style={{
                      background: showWhy ? `rgba(${theme.accent},0.18)` : "rgba(255,255,255,0.04)",
                      border: `1px solid ${showWhy ? `rgba(${theme.accent},0.4)` : "rgba(255,255,255,0.08)"}`,
                      color: showWhy ? `rgba(${theme.accent},1)` : "hsl(240 5% 65%)",
                    }}
                    data-testid="button-why"
                  >
                    <HelpCircle size={13} />
                    {showWhy ? "Hide explanation" : "Why does this work?"}
                  </button>

                  <AnimatePresence>
                    {showWhy && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, marginTop: 0 }}
                        animate={{ opacity: 1, height: "auto", marginTop: 8 }}
                        exit={{ opacity: 0, height: 0, marginTop: 0 }}
                        className="overflow-hidden"
                      >
                        <div
                          className="rounded-2xl p-4 flex gap-3 text-xs sm:text-sm leading-relaxed backdrop-blur-md"
                          style={{
                            background: `rgba(${theme.accent},0.08)`,
                            border: `1px solid rgba(${theme.accent},0.22)`,
                            color: "hsl(220 14% 85%)",
                          }}
                        >
                          <div className="shrink-0"><PipAvatar size={28} mode="happy" /></div>
                          <span>{current.explanation}</span>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Ask Dot input */}
            {!answered && attempts > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl flex items-center gap-2 px-3 py-2 mb-4 backdrop-blur-md"
                style={{ background: "rgba(20,15,35,0.55)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                <PipAvatar size={26} />
                <input
                  value={askInput}
                  onChange={e => setAskInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleAskPip()}
                  placeholder="Ask Dot for a nudge..."
                  className="flex-1 bg-transparent text-sm outline-none"
                  style={{ color: "hsl(220 14% 88%)" }}
                  disabled={askLoading}
                  data-testid="ask-pip-input"
                />
                <button
                  onClick={handleAskPip}
                  disabled={!askInput.trim() || askLoading}
                  className="w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-30"
                  style={{ background: `rgba(${theme.accent},0.18)`, color: `rgba(${theme.accent},1)` }}
                >
                  <Send size={13} />
                </button>
              </motion.div>
            )}

            {/* Dot custom reply */}
            {pipReply && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl p-4 mb-4 text-sm leading-relaxed flex gap-3 backdrop-blur-md"
                style={{ background: "rgba(20,178,220,0.08)", border: "1px solid rgba(20,178,220,0.2)", color: "hsl(220 14% 85%)" }}
              >
                <div className="shrink-0"><PipAvatar size={28} /></div>
                <span>{pipReply}</span>
              </motion.div>
            )}

            {/* Next button */}
            {answered && (
              <motion.button
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleNext}
                className="w-full py-4 rounded-2xl font-bold text-sm sm:text-base flex items-center justify-center gap-2"
                style={{
                  background: `linear-gradient(135deg, ${theme.from}, ${theme.to})`,
                  color: "white",
                  boxShadow: `0 10px 32px rgba(${theme.accent},0.4)`,
                }}
                data-testid="button-next"
              >
                {currentIdx + 1 >= questions.length ? "See Results" : "Continue"}
                <ChevronRight size={18} />
              </motion.button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </PageShell>
  );
}
