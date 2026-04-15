import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import {
  useGenerateBossChallenge,
  useSubmitBossChallenge,
  getGetLeaderboardQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { isLoggedIn } from "@/lib/auth";
import { useAudio } from "@/hooks/use-audio";
import { Trophy, Home, Clock, Zap } from "lucide-react";

type Question = {
  id: string;
  topic: string;
  questionText: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: number;
};

const BOSS_TIME = 180;

export default function Boss() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { playSound } = useAudio();

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const [phase, setPhase] = useState<"intro" | "loading" | "playing" | "done">("intro");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answered, setAnswered] = useState(false);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(BOSS_TIME);
  const [result, setResult] = useState<{ rank: number; xpEarned: number; percentage: number } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  const generateMutation = useGenerateBossChallenge({
    mutation: {
      onSuccess(data) {
        setQuestions(data.questions as Question[]);
        setPhase("playing");
        startTimeRef.current = Date.now();
        timerRef.current = setInterval(() => {
          setTimeLeft(t => {
            if (t <= 1) { handleTimeUp(); return 0; }
            return t - 1;
          });
        }, 1000);
      },
      onError(err: any) {
        alert(err?.data?.error ?? "Not enough topics studied yet! Study some topics first.");
        navigate("/study");
      },
    },
  });

  const submitMutation = useSubmitBossChallenge({
    mutation: {
      onSuccess(data) {
        setResult({ rank: data.rank, xpEarned: data.xpEarned, percentage: data.percentage });
        setPhase("done");
        queryClient.invalidateQueries({ queryKey: getGetLeaderboardQueryKey() });
      },
    },
  });

  const handleTimeUp = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    const timeMs = BOSS_TIME * 1000;
    const topics = [...new Set(questions.map(q => q.topic))];
    submitMutation.mutate({ data: { score, totalQuestions: questions.length, timeMs, topics } });
    setPhase("done");
  }, [score, questions]);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  function startChallenge() {
    setPhase("loading");
    generateMutation.mutate({});
  }

  function handleSelect(idx: number) {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    const correct = idx === questions[currentIdx].correctIndex;
    if (correct) {
      playSound("correct");
      setScore(s => s + 1);
    } else {
      playSound("wrong");
    }
  }

  function handleNext() {
    setSelected(null);
    setAnswered(false);
    if (currentIdx + 1 >= questions.length) {
      if (timerRef.current) clearInterval(timerRef.current);
      const timeMs = (BOSS_TIME - timeLeft) * 1000;
      const topics = [...new Set(questions.map(q => q.topic))];
      submitMutation.mutate({ data: { score: score + (selected === questions[currentIdx].correctIndex ? 0 : 0), totalQuestions: questions.length, timeMs, topics } });
    } else {
      setCurrentIdx(i => i + 1);
    }
  }

  function finish() {
    if (timerRef.current) clearInterval(timerRef.current);
    const timeMs = (BOSS_TIME - timeLeft) * 1000;
    const topics = [...new Set(questions.map(q => q.topic))];
    submitMutation.mutate({ data: { score, totalQuestions: questions.length, timeMs, topics } });
  }

  const current = questions[currentIdx];
  const mins = Math.floor(timeLeft / 60).toString().padStart(2, "0");
  const secs = (timeLeft % 60).toString().padStart(2, "0");
  const timerColor = timeLeft <= 30 ? "hsl(0 84% 60%)" : timeLeft <= 60 ? "hsl(30 100% 55%)" : "hsl(180 100% 50%)";

  if (phase === "intro") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md text-center"
        >
          <div className="rounded-2xl border border-border p-10" style={{ background: "hsl(240 10% 6%)" }}>
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Trophy size={56} className="mx-auto mb-4" style={{ color: "hsl(270 100% 60%)" }} />
            </motion.div>
            <h1 className="text-3xl font-black mb-2" style={{ color: "hsl(270 100% 70%)" }}>BOSS CHALLENGE</h1>
            <p className="text-muted-foreground text-sm mb-2">10 questions · 3 minute countdown · global ranking</p>
            <p className="text-xs text-muted-foreground mb-8">The AI mixes everything you've studied. Good luck.</p>
            <div className="flex gap-3">
              <button
                onClick={() => navigate("/dashboard")}
                className="flex-1 py-3 rounded-lg border border-border text-sm font-semibold hover:border-primary transition-colors flex items-center justify-center gap-1.5"
                data-testid="button-back"
              >
                <Home size={14} /> Back
              </button>
              <button
                onClick={startChallenge}
                className="flex-1 py-3 rounded-lg font-black text-sm transition-all hover:scale-[1.02]"
                style={{ background: "hsl(270 100% 60%)", color: "white", boxShadow: "0 0 30px hsl(270 100% 60% / 0.5)" }}
                data-testid="button-start"
              >
                Start
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (phase === "loading") {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 rounded-full border-2 border-transparent"
          style={{ borderTopColor: "hsl(270 100% 60%)" }}
        />
        <p className="text-sm text-muted-foreground tracking-widest animate-pulse">SUMMONING THE BOSS...</p>
      </div>
    );
  }

  if (phase === "done") {
    const pct = result?.percentage ?? 0;
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md text-center"
        >
          <div className="rounded-2xl border border-border p-10" style={{ background: "hsl(240 10% 6%)" }}>
            <Trophy size={48} className="mx-auto mb-4" style={{ color: "hsl(270 100% 60%)" }} />
            <div className="text-5xl font-black mb-2" style={{ color: pct >= 80 ? "hsl(140 70% 50%)" : "hsl(270 100% 60%)" }}>
              {Math.round(pct)}%
            </div>
            <p className="text-lg font-bold mb-1">{score} / {questions.length} correct</p>
            {result && (
              <>
                <p className="text-muted-foreground text-sm mb-3">Global Rank: <span className="text-foreground font-bold">#{result.rank}</span></p>
                {result.xpEarned > 0 && (
                  <div className="mb-6 py-2 px-5 rounded-full inline-block font-bold text-sm" style={{ background: "hsl(180 100% 50% / 0.1)", color: "hsl(180 100% 50%)", border: "1px solid hsl(180 100% 50% / 0.3)" }}>
                    +{result.xpEarned} XP
                  </div>
                )}
              </>
            )}
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => navigate("/dashboard")}
                className="flex-1 py-3 rounded-lg border border-border text-sm font-semibold hover:border-primary transition-colors"
                data-testid="button-dashboard"
              >
                Dashboard
              </button>
              <button
                onClick={() => navigate("/leaderboard")}
                className="flex-1 py-3 rounded-lg font-bold text-sm"
                style={{ background: "hsl(270 100% 60%)", color: "white" }}
                data-testid="button-leaderboard"
              >
                Leaderboard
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
      {/* Timer header */}
      <div className="border-b border-border px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap size={16} style={{ color: "hsl(270 100% 60%)" }} />
          <span className="text-sm font-bold" style={{ color: "hsl(270 100% 60%)" }}>BOSS CHALLENGE</span>
        </div>
        <motion.div
          animate={timeLeft <= 10 ? { scale: [1, 1.1, 1] } : {}}
          transition={{ duration: 0.5, repeat: Infinity }}
          className="flex items-center gap-1.5 font-black text-lg"
          style={{ color: timerColor }}
        >
          <Clock size={16} />
          {mins}:{secs}
        </motion.div>
        <span className="text-sm text-muted-foreground">{currentIdx + 1} / {questions.length}</span>
      </div>

      <div className="h-1 bg-muted">
        <motion.div
          animate={{ width: `${((BOSS_TIME - timeLeft) / BOSS_TIME) * 100}%` }}
          className="h-full"
          style={{ background: timerColor, transition: "background 0.5s" }}
        />
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.25 }}
              className="rounded-2xl border border-border p-6 sm:p-8"
              style={{ background: "hsl(240 10% 6%)", borderColor: answered ? undefined : "hsl(270 100% 60% / 0.3)" }}
            >
              <span className="text-xs font-bold px-3 py-1 rounded-full mb-4 inline-block" style={{ background: "hsl(270 100% 60% / 0.12)", color: "hsl(270 100% 70%)" }}>
                {current.topic}
              </span>
              <h2 className="text-lg font-bold leading-relaxed mb-6">{current.questionText}</h2>

              <div className="space-y-3 mb-6">
                {current.options.map((opt, i) => {
                  const isCorrect = i === current.correctIndex;
                  const isSelected = i === selected;
                  let borderColor = "hsl(240 10% 15%)";
                  let bg = "hsl(240 10% 8%)";
                  let textColor = "hsl(0 0% 98%)";
                  if (answered) {
                    if (isCorrect) { borderColor = "hsl(140 70% 50%)"; bg = "hsl(140 70% 50% / 0.12)"; textColor = "hsl(140 70% 60%)"; }
                    else if (isSelected) { borderColor = "hsl(0 84% 60%)"; bg = "hsl(0 84% 60% / 0.1)"; textColor = "hsl(0 84% 70%)"; }
                  }
                  return (
                    <motion.button
                      key={i}
                      onClick={() => handleSelect(i)}
                      disabled={answered}
                      whileHover={!answered ? { scale: 1.01 } : {}}
                      className="w-full text-left rounded-xl border px-4 py-3.5 text-sm font-medium transition-all"
                      style={{ borderColor, background: bg, color: textColor }}
                      data-testid={`button-option-${i}`}
                    >
                      <span className="font-bold mr-2">{String.fromCharCode(65 + i)}.</span>{opt}
                    </motion.button>
                  );
                })}
              </div>

              {answered && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <div
                    className="rounded-xl p-4 text-sm mb-3 leading-relaxed"
                    style={{
                      background: selected === current.correctIndex ? "hsl(140 70% 50% / 0.08)" : "hsl(0 84% 60% / 0.08)",
                      borderLeft: `3px solid ${selected === current.correctIndex ? "hsl(140 70% 50%)" : "hsl(0 84% 60%)"}`,
                    }}
                  >
                    {current.explanation}
                  </div>
                  <button
                    onClick={handleNext}
                    className="w-full py-3 rounded-lg font-bold text-sm transition-all hover:scale-[1.01]"
                    style={{ background: "hsl(270 100% 60%)", color: "white" }}
                    data-testid="button-next"
                  >
                    {currentIdx + 1 >= questions.length ? "Finish" : "Next"}
                  </button>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
