import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  useGetCurrentUser,
  useGenerateQuestions,
  useGetHint,
  useRecordAnswer,
  getGetUserProgressQueryKey,
  getGetTopicHistoryQueryKey,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { isLoggedIn } from "@/lib/auth";
import { useAudio } from "@/hooks/use-audio";
import { ChevronRight, Home, Send } from "lucide-react";
import { PipAvatar } from "@/components/Pip";

type Question = {
  id: string;
  topic: string;
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: number;
};

async function askPipSocratic(questionText: string, topic: string, wrongAnswer: string, attemptNum: number): Promise<string> {
  const token = localStorage.getItem("nexuslearn_token");
  const message = `I answered "${wrongAnswer}" but I think it's wrong. This is attempt ${attemptNum}/3. Don't tell me the answer.`;
  const context = `Question: "${questionText}" | Topic: ${topic}`;
  try {
    const res = await fetch("/api/pip/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ message, context }),
    });
    const data = await res.json();
    return data.reply ?? "Think about the core principle here...";
  } catch {
    return "Think carefully about the underlying concept.";
  }
}

export default function Study() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { playSound } = useAudio();

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const { data: user } = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey() } });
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
  const startTimeRef = useRef<number>(Date.now());

  const generateMutation = useGenerateQuestions({
    mutation: {
      onSuccess(data) {
        setQuestions(data.questions as Question[]);
        startTimeRef.current = Date.now();
      },
    },
  });

  const hintMutation = useGetHint({ mutation: {} });

  const recordMutation = useRecordAnswer({
    mutation: {
      onSuccess(data) { setKpGained(p => p + data.xpEarned); },
    },
  });

  useEffect(() => {
    if (user?.weeklyTopic) {
      generateMutation.mutate({ data: { topic: user.weeklyTopic, level: 1, count: 5 } });
    }
  }, [user?.weeklyTopic]);

  const current = questions[currentIdx];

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
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      playSound("wrong");

      if (newAttempts >= 3) {
        // Breakdown mode
        setAnswered(true);
        setCorrect(false);
        setBreakdownMode(true);
        const timeMs = Date.now() - startTimeRef.current;
        recordMutation.mutate({ data: { questionId: current.id, topic: current.topic, correct: false, timeMs, difficulty: current.difficulty } });
        setPipMsg(null);
      } else {
        // Socratic hint
        setPipLoading(true);
        const hint = await askPipSocratic(current.questionText, current.topic, current.options[idx], newAttempts);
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
    const context = `Question: "${current?.questionText}" | Topic: ${current?.topic}`;
    try {
      const res = await fetch("/api/pip/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ message: q, context }),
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

  if (generateMutation.isPending || (questions.length === 0 && !generateMutation.isError)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4" style={{ background: "#1A1A1B" }}>
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 rounded-full border-2 border-transparent"
          style={{ borderTopColor: "hsl(158 60% 58%)", borderRightColor: "hsl(191 85% 55%)" }}
        />
        <p className="text-xs tracking-widest" style={{ color: "hsl(240 5% 45%)" }}>GENERATING PUZZLES</p>
      </div>
    );
  }

  if (generateMutation.isError) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#1A1A1B" }}>
        <div className="text-center">
          <p className="text-sm mb-4" style={{ color: "hsl(0 72% 58%)" }}>Failed to generate questions.</p>
          <button onClick={() => navigate("/dashboard")} className="px-4 py-2 rounded-xl text-sm" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(220 14% 80%)" }}>← Dashboard</button>
        </div>
      </div>
    );
  }

  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#1A1A1B" }}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm text-center">
          <div className="rounded-2xl p-8" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <PipAvatar size={60} />
            <div className="mt-4 text-4xl font-bold mb-1" style={{ color: pct >= 80 ? "hsl(158 60% 58%)" : pct >= 50 ? "hsl(191 85% 55%)" : "hsl(38 90% 58%)" }}>
              {pct}%
            </div>
            <p className="text-base font-medium mb-1" style={{ color: "hsl(220 14% 80%)" }}>{score} / {questions.length} correct</p>
            <p className="text-xs mb-5" style={{ color: "hsl(240 5% 45%)" }}>
              {pct >= 80 ? "Solid session." : pct >= 50 ? "Good effort. Keep going." : "Pip's got your back — more practice needed."}
            </p>
            {kpGained > 0 && (
              <div className="mb-5 text-sm font-semibold py-2 px-4 rounded-full inline-block" style={{ background: "rgba(95,218,160,0.1)", border: "1px solid rgba(95,218,160,0.2)", color: "hsl(158 60% 62%)" }}>
                +{kpGained} Knowledge Points
              </div>
            )}
            <div className="flex gap-3 mt-2">
              <button onClick={() => navigate("/dashboard")} className="flex-1 py-2.5 rounded-xl text-sm font-medium" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(220 14% 70%)" }} data-testid="button-dashboard">Dashboard</button>
              <button onClick={() => { setQuestions([]); setCurrentIdx(0); setScore(0); setDone(false); setKpGained(0); generateMutation.mutate({ data: { topic: user?.weeklyTopic ?? "", level: 1, count: 5 } }); }}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold btn-elevate" style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }} data-testid="button-again">
                Again
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#1A1A1B" }}>
      {/* Progress bar */}
      <div className="h-0.5" style={{ background: "rgba(255,255,255,0.06)" }}>
        <motion.div animate={{ width: `${(currentIdx / questions.length) * 100}%` }} className="h-full"
          style={{ background: "linear-gradient(90deg, hsl(158 60% 55%), hsl(191 85% 55%))" }} />
      </div>

      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-4">
        <button onClick={() => navigate("/dashboard")} style={{ color: "hsl(240 5% 45%)" }}>
          <Home size={18} />
        </button>
        <div className="text-xs font-medium" style={{ color: "hsl(240 5% 50%)" }}>
          {currentIdx + 1} <span style={{ color: "hsl(240 5% 35%)" }}>/ {questions.length}</span>
        </div>
        <div className="text-xs font-semibold" style={{ color: "hsl(158 60% 58%)" }}>
          {attempts > 0 && !answered && `Attempt ${attempts + 1}/3`}
        </div>
      </div>

      <div className="flex-1 flex flex-col px-5 pb-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.28 }}
            className="flex-1 flex flex-col"
          >
            {/* Topic badge */}
            <div className="mb-4">
              <span className="text-[10px] font-semibold tracking-widest px-2.5 py-1 rounded-full" style={{ background: "rgba(95,218,160,0.08)", color: "hsl(158 60% 60%)" }}>
                {current.topic.toUpperCase()}
              </span>
            </div>

            {/* Question */}
            <h2 className="text-base font-semibold leading-relaxed mb-6" style={{ color: "hsl(220 14% 88%)" }}>
              {current.questionText}
            </h2>

            {/* Options */}
            <div className="space-y-3 mb-5">
              {current.options.map((opt, i) => {
                const isCorrect = i === current.correctIndex;
                const isUsed = usedIndices.includes(i);
                let bg = "rgba(255,255,255,0.04)";
                let border = "rgba(255,255,255,0.07)";
                let textColor = "hsl(220 14% 80%)";

                if (answered && isCorrect) { bg = "rgba(95,218,160,0.1)"; border = "rgba(95,218,160,0.4)"; textColor = "hsl(158 60% 65%)"; }
                else if (isUsed && !isCorrect) { bg = "rgba(239,68,68,0.07)"; border = "rgba(239,68,68,0.25)"; textColor = "hsl(0 72% 62%)"; }
                else if (answered && !isUsed) { bg = "rgba(255,255,255,0.02)"; textColor = "hsl(240 5% 38%)"; }

                const disabled = answered || (isUsed && !isCorrect);

                return (
                  <motion.button
                    key={i}
                    onClick={() => handleSelect(i)}
                    disabled={disabled}
                    whileHover={!disabled ? { x: 2 } : {}}
                    whileTap={!disabled ? { scale: 0.99 } : {}}
                    className="w-full text-left rounded-xl px-4 py-3.5 text-sm transition-all flex items-center gap-3"
                    style={{ background: bg, border: `1px solid ${border}`, color: textColor }}
                    data-testid={`option-${i}`}
                  >
                    <span className="w-6 h-6 rounded-full border flex-shrink-0 flex items-center justify-center text-xs font-semibold"
                      style={{ borderColor: border, color: textColor }}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    {opt}
                  </motion.button>
                );
              })}
            </div>

            {/* Pip message / hint */}
            <AnimatePresence>
              {(pipMsg || pipLoading || breakdownMode) && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="rounded-2xl p-4 mb-4 flex gap-3"
                  style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
                >
                  <div className="shrink-0 mt-0.5"><PipAvatar size={32} /></div>
                  <div className="flex-1">
                    {pipLoading && (
                      <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1, repeat: Infinity }} className="flex gap-1 mt-2">
                        {[0,1,2].map(i => <div key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: "hsl(158 60% 58%)" }} />)}
                      </motion.div>
                    )}
                    {pipMsg && !pipLoading && (
                      <p className="text-sm leading-snug" style={{ color: "hsl(220 14% 78%)" }}>{pipMsg}</p>
                    )}
                    {breakdownMode && !pipMsg && (
                      <div>
                        <p className="text-xs font-semibold mb-1" style={{ color: "hsl(38 90% 62%)" }}>Breakdown Mode</p>
                        <p className="text-sm leading-snug mb-2" style={{ color: "hsl(220 14% 75%)" }}>
                          Three attempts used. Here's the explanation: {current.explanation}
                        </p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Ask Pip input */}
            {!answered && attempts > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-xl flex gap-2 px-3 py-2.5 mb-4"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }}
              >
                <PipAvatar size={22} />
                <input
                  value={askInput}
                  onChange={e => setAskInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleAskPip()}
                  placeholder="Ask Pip for a nudge..."
                  className="flex-1 bg-transparent text-xs outline-none"
                  style={{ color: "hsl(220 14% 80%)" }}
                  disabled={askLoading}
                  data-testid="ask-pip-input"
                />
                <button onClick={handleAskPip} disabled={!askInput.trim() || askLoading} className="disabled:opacity-30">
                  <Send size={13} style={{ color: "hsl(158 60% 58%)" }} />
                </button>
              </motion.div>
            )}

            {/* Pip custom reply */}
            {pipReply && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="rounded-2xl p-3 mb-4 text-xs leading-snug flex gap-2.5" style={{ background: "rgba(95,218,160,0.06)", border: "1px solid rgba(95,218,160,0.15)", color: "hsl(220 14% 75%)" }}>
                <PipAvatar size={24} />
                <span>{pipReply}</span>
              </motion.div>
            )}

            {/* Next button */}
            {answered && (
              <motion.button
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={handleNext}
                className="w-full py-3 rounded-xl font-semibold text-sm btn-elevate flex items-center justify-center gap-2"
                style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }}
                data-testid="button-next"
              >
                {currentIdx + 1 >= questions.length ? "See Results" : "Continue"}
                <ChevronRight size={16} />
              </motion.button>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
