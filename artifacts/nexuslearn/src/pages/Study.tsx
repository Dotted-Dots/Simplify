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
import { Zap, ChevronRight, Lightbulb, CheckCircle, XCircle, Home } from "lucide-react";

type Question = {
  id: string;
  topic: string;
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: number;
};

function ConfettiParticle({ i }: { i: number }) {
  const colors = ["hsl(180 100% 50%)", "hsl(270 100% 60%)", "hsl(60 100% 60%)", "hsl(30 100% 60%)"];
  const color = colors[i % colors.length];
  const x = (Math.random() - 0.5) * 300;
  const y = -(Math.random() * 200 + 100);
  return (
    <motion.div
      className="absolute w-2 h-2 rounded-sm pointer-events-none"
      style={{ background: color, top: "50%", left: "50%" }}
      initial={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
      animate={{ opacity: 0, x, y, rotate: Math.random() * 360, scale: 0 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
    />
  );
}

export default function Study() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { playSound } = useAudio();

  useEffect(() => {
    if (!isLoggedIn()) navigate("/login");
  }, [navigate]);

  const { data: user } = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey() } });

  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [shake, setShake] = useState(false);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [xpGained, setXpGained] = useState(0);
  const startTimeRef = useRef<number>(Date.now());

  const generateMutation = useGenerateQuestions({
    mutation: {
      onSuccess(data) {
        setQuestions(data.questions as Question[]);
        startTimeRef.current = Date.now();
      },
    },
  });

  const hintMutation = useGetHint({
    mutation: {
      onSuccess(data) { setHint(data.hint); },
    },
  });

  const recordMutation = useRecordAnswer({
    mutation: {
      onSuccess(data) {
        setXpGained(prev => prev + data.xpEarned);
      },
    },
  });

  useEffect(() => {
    if (user?.weeklyTopic) {
      generateMutation.mutate({ data: { topic: user.weeklyTopic, level: 1, count: 5 } });
    }
  }, [user?.weeklyTopic]);

  const current = questions[currentIdx];

  function handleSelect(idx: number) {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);

    const correct = idx === current.correctIndex;
    const timeMs = Date.now() - startTimeRef.current;

    if (correct) {
      playSound("correct");
      setShowConfetti(true);
      setScore(s => s + 1);
      setTimeout(() => setShowConfetti(false), 900);
    } else {
      playSound("wrong");
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }

    recordMutation.mutate({
      data: {
        questionId: current.id,
        topic: current.topic,
        correct,
        timeMs,
        difficulty: current.difficulty,
      },
    });

    startTimeRef.current = Date.now();
  }

  function handleHint() {
    if (!current || !selected === null) return;
    hintMutation.mutate({
      data: {
        questionText: current.questionText,
        topic: current.topic,
        selectedAnswer: current.options[selected!] ?? "",
      },
    });
  }

  function handleNext() {
    setSelected(null);
    setAnswered(false);
    setHint(null);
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
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 rounded-full border-2 border-transparent"
          style={{ borderTopColor: "hsl(180 100% 50%)", borderRightColor: "hsl(270 100% 60%)" }}
        />
        <motion.p
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-sm text-muted-foreground tracking-widest"
        >
          AI IS CRAFTING YOUR PUZZLES...
        </motion.p>
      </div>
    );
  }

  if (generateMutation.isError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-4">Failed to generate questions. Check your connection.</p>
          <button onClick={() => navigate("/dashboard")} className="px-4 py-2 border border-border rounded-lg text-sm hover:border-primary transition-colors">Back to Dashboard</button>
        </div>
      </div>
    );
  }

  if (done) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md text-center"
        >
          <div
            className="rounded-2xl border border-border p-10"
            style={{ background: "hsl(240 10% 6%)" }}
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-6xl font-black mb-2"
              style={{ color: pct >= 80 ? "hsl(140 70% 50%)" : pct >= 50 ? "hsl(180 100% 50%)" : "hsl(30 100% 55%)" }}
            >
              {pct}%
            </motion.div>
            <p className="text-xl font-bold mb-1">{score} / {questions.length} correct</p>
            <p className="text-muted-foreground text-sm mb-6">
              {pct >= 80 ? "Excellent work! You crushed it." : pct >= 50 ? "Good effort! Keep pushing." : "Keep at it — the AI will help you level up."}
            </p>
            {xpGained > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 py-3 px-5 rounded-full inline-block font-bold text-sm"
                style={{ background: "hsl(180 100% 50% / 0.1)", color: "hsl(180 100% 50%)", border: "1px solid hsl(180 100% 50% / 0.3)" }}
              >
                +{xpGained} XP earned
              </motion.div>
            )}
            <div className="flex gap-3">
              <button
                onClick={() => navigate("/dashboard")}
                className="flex-1 py-3 rounded-lg border border-border text-sm font-semibold hover:border-primary transition-colors flex items-center justify-center gap-2"
                data-testid="button-dashboard"
              >
                <Home size={15} /> Dashboard
              </button>
              <button
                onClick={() => {
                  setQuestions([]);
                  setCurrentIdx(0);
                  setScore(0);
                  setDone(false);
                  setXpGained(0);
                  generateMutation.mutate({ data: { topic: user?.weeklyTopic ?? "", level: 1, count: 5 } });
                }}
                className="flex-1 py-3 rounded-lg font-bold text-sm transition-all hover:scale-[1.02]"
                style={{ background: "hsl(180 100% 50%)", color: "hsl(240 10% 4%)" }}
                data-testid="button-play-again"
              >
                Play Again
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <div className="border-b border-border px-6 py-4 flex items-center justify-between">
        <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
          <Home size={18} />
        </button>
        <div className="text-sm text-muted-foreground">
          Question <span className="text-foreground font-bold">{currentIdx + 1}</span> / {questions.length}
        </div>
        <div className="text-sm font-bold" style={{ color: "hsl(180 100% 50%)" }}>
          {score} correct
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-muted">
        <motion.div
          animate={{ width: `${((currentIdx) / questions.length) * 100}%` }}
          className="h-full"
          style={{ background: "linear-gradient(90deg, hsl(180 100% 50%), hsl(270 100% 60%))" }}
        />
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl relative">
          {/* Confetti */}
          {showConfetti && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden z-20">
              {Array.from({ length: 20 }).map((_, i) => <ConfettiParticle key={i} i={i} />)}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: shake ? [-8, 8, -6, 6, -4, 4, 0] : 0, y: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.3 }}
              className="rounded-2xl border border-border p-6 sm:p-8"
              style={{ background: "hsl(240 10% 6%)" }}
            >
              {/* Topic badge */}
              <div className="flex items-center gap-2 mb-5">
                <span
                  className="text-xs font-bold px-3 py-1 rounded-full"
                  style={{ background: "hsl(180 100% 50% / 0.1)", color: "hsl(180 100% 50%)", border: "1px solid hsl(180 100% 50% / 0.3)" }}
                >
                  {current.topic}
                </span>
                <span className="text-xs text-muted-foreground">Difficulty: {current.difficulty}</span>
              </div>

              {/* Question */}
              <h2 className="text-lg sm:text-xl font-bold leading-relaxed mb-6">
                {current.questionText}
              </h2>

              {/* Options */}
              <div className="space-y-3 mb-6">
                {current.options.map((opt, i) => {
                  const isCorrect = i === current.correctIndex;
                  const isSelected = i === selected;
                  let borderColor = "hsl(240 10% 15%)";
                  let bg = "hsl(240 10% 8%)";
                  let textColor = "hsl(0 0% 98%)";

                  if (answered) {
                    if (isCorrect) {
                      borderColor = "hsl(140 70% 50%)";
                      bg = "hsl(140 70% 50% / 0.12)";
                      textColor = "hsl(140 70% 60%)";
                    } else if (isSelected && !isCorrect) {
                      borderColor = "hsl(0 84% 60%)";
                      bg = "hsl(0 84% 60% / 0.1)";
                      textColor = "hsl(0 84% 70%)";
                    }
                  }

                  return (
                    <motion.button
                      key={i}
                      onClick={() => handleSelect(i)}
                      disabled={answered}
                      whileHover={!answered ? { scale: 1.01 } : {}}
                      whileTap={!answered ? { scale: 0.99 } : {}}
                      className="w-full text-left rounded-xl border px-4 py-3.5 text-sm font-medium transition-all flex items-center gap-3"
                      style={{ borderColor, background: bg, color: textColor }}
                      data-testid={`button-option-${i}`}
                    >
                      <span
                        className="w-6 h-6 rounded-full border flex-shrink-0 flex items-center justify-center text-xs font-bold"
                        style={{ borderColor, color: textColor }}
                      >
                        {answered && isCorrect ? <CheckCircle size={16} /> : answered && isSelected ? <XCircle size={16} /> : String.fromCharCode(65 + i)}
                      </span>
                      {opt}
                    </motion.button>
                  );
                })}
              </div>

              {/* Post-answer UI */}
              <AnimatePresence>
                {answered && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-3"
                  >
                    {/* Explanation */}
                    <div
                      className="rounded-xl p-4 text-sm leading-relaxed"
                      style={{
                        background: selected === current.correctIndex ? "hsl(140 70% 50% / 0.08)" : "hsl(0 84% 60% / 0.08)",
                        borderLeft: `3px solid ${selected === current.correctIndex ? "hsl(140 70% 50%)" : "hsl(0 84% 60%)"}`,
                        color: "hsl(0 0% 85%)",
                      }}
                    >
                      <p className="font-bold text-xs mb-1" style={{ color: selected === current.correctIndex ? "hsl(140 70% 60%)" : "hsl(0 84% 70%)" }}>
                        {selected === current.correctIndex ? "Correct!" : "Not quite —"}
                      </p>
                      {current.explanation}
                    </div>

                    {/* Hint button (only on wrong) */}
                    {selected !== current.correctIndex && !hint && (
                      <button
                        onClick={handleHint}
                        disabled={hintMutation.isPending}
                        className="w-full py-2.5 rounded-lg border border-border text-sm font-medium flex items-center justify-center gap-2 hover:border-primary transition-colors"
                        data-testid="button-hint"
                      >
                        <Lightbulb size={15} style={{ color: "hsl(60 100% 60%)" }} />
                        {hintMutation.isPending ? "Getting hint..." : "Get a hint"}
                      </button>
                    )}

                    {hint && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl p-4 text-sm"
                        style={{ background: "hsl(60 100% 60% / 0.07)", borderLeft: "3px solid hsl(60 100% 60%)", color: "hsl(0 0% 85%)" }}
                      >
                        <p className="font-bold text-xs mb-1" style={{ color: "hsl(60 100% 60%)" }}>AI Hint</p>
                        {hint}
                      </motion.div>
                    )}

                    <button
                      onClick={handleNext}
                      className="w-full py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
                      style={{ background: "hsl(180 100% 50%)", color: "hsl(240 10% 4%)" }}
                      data-testid="button-next"
                    >
                      {currentIdx + 1 >= questions.length ? "See Results" : "Next Question"}
                      <ChevronRight size={16} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
