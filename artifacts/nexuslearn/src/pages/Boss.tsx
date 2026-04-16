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
import { Home, Clock } from "lucide-react";
import BottomNav from "@/components/BottomNav";
import { PipAvatar } from "@/components/Pip";

type Question = {
  id: string; topic: string; questionText: string; options: string[];
  correctIndex: number; explanation: string; difficulty: number;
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

  const generateMutation = useGenerateBossChallenge({
    mutation: {
      onSuccess(data) {
        setQuestions(data.questions as Question[]);
        setPhase("playing");
        timerRef.current = setInterval(() => {
          setTimeLeft(t => {
            if (t <= 1) { handleTimeUp(); return 0; }
            return t - 1;
          });
        }, 1000);
      },
      onError(err: any) {
        alert(err?.data?.error ?? "Study some topics first before attempting a sprint!");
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
    const topics = [...new Set(questions.map(q => q.topic))];
    submitMutation.mutate({ data: { score, totalQuestions: questions.length, timeMs: BOSS_TIME * 1000, topics } });
    setPhase("done");
  }, [score, questions]);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  function handleSelect(idx: number) {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    const isCorrect = idx === questions[currentIdx].correctIndex;
    if (isCorrect) { playSound("correct"); setScore(s => s + 1); }
    else { playSound("wrong"); }
  }

  function handleNext() {
    setSelected(null);
    setAnswered(false);
    if (currentIdx + 1 >= questions.length) {
      if (timerRef.current) clearInterval(timerRef.current);
      const timeMs = (BOSS_TIME - timeLeft) * 1000;
      const topics = [...new Set(questions.map(q => q.topic))];
      submitMutation.mutate({ data: { score, totalQuestions: questions.length, timeMs, topics } });
    } else {
      setCurrentIdx(i => i + 1);
    }
  }

  const current = questions[currentIdx];
  const mins = Math.floor(timeLeft / 60).toString().padStart(2, "0");
  const secs = (timeLeft % 60).toString().padStart(2, "0");
  const timerColor = timeLeft <= 30 ? "hsl(0 72% 58%)" : timeLeft <= 60 ? "hsl(38 90% 58%)" : "hsl(158 60% 58%)";

  if (phase === "intro") {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 pb-20" style={{ background: "#1A1A1B" }}>
        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm text-center">
          <div className="rounded-2xl p-8" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <motion.div animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 2.5, repeat: Infinity }}>
              <svg width="52" height="52" viewBox="0 0 22 22" fill="none" className="mx-auto mb-4">
                <path d="M11 2 L13.5 8.5 L20.5 9.5 L15.5 14.5 L17 21 L11 18 L5 21 L6.5 14.5 L1.5 9.5 L8.5 8.5 Z"
                  stroke="hsl(158 60% 58%)" strokeWidth="1.4" strokeLinejoin="round" fill="rgba(95,218,160,0.08)" />
              </svg>
            </motion.div>
            <h1 className="text-2xl font-bold mb-1" style={{ color: "hsl(220 14% 90%)" }}>Mastery Sprint</h1>
            <p className="text-sm mb-1" style={{ color: "hsl(240 5% 50%)" }}>10 questions · 3 minutes · global ranking</p>
            <p className="text-xs mb-7" style={{ color: "hsl(240 5% 40%)" }}>Pip will mix questions from everything you've studied.</p>
            <div className="flex gap-3">
              <button onClick={() => navigate("/dashboard")} className="flex-1 py-2.5 rounded-xl text-sm" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(220 14% 65%)" }} data-testid="button-back">
                <Home size={14} className="inline mr-1" />Back
              </button>
              <button
                onClick={() => { setPhase("loading"); generateMutation.mutate({}); }}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm btn-elevate"
                style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }}
                data-testid="button-start"
              >
                Start
              </button>
            </div>
          </div>
        </motion.div>
        <BottomNav />
      </div>
    );
  }

  if (phase === "loading") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4" style={{ background: "#1A1A1B" }}>
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 rounded-full border-2 border-transparent"
          style={{ borderTopColor: "hsl(158 60% 58%)" }} />
        <p className="text-xs tracking-widest" style={{ color: "hsl(240 5% 45%)" }}>PREPARING SPRINT</p>
      </div>
    );
  }

  if (phase === "done") {
    const pct = result?.percentage ?? 0;
    return (
      <div className="min-h-screen flex items-center justify-center px-4 pb-20" style={{ background: "#1A1A1B" }}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm text-center">
          <div className="rounded-2xl p-8" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <PipAvatar size={52} />
            <div className="text-4xl font-bold mt-4 mb-1" style={{ color: pct >= 80 ? "hsl(158 60% 58%)" : "hsl(38 90% 58%)" }}>
              {Math.round(pct)}%
            </div>
            <p className="text-sm font-medium mb-1" style={{ color: "hsl(220 14% 78%)" }}>{score} / {questions.length} correct</p>
            {result && <p className="text-xs mb-5" style={{ color: "hsl(240 5% 45%)" }}>Global rank: <span className="font-bold" style={{ color: "hsl(220 14% 70%)" }}>#{result.rank}</span></p>}
            {result?.xpEarned && result.xpEarned > 0 && (
              <div className="mb-5 inline-block text-xs font-semibold px-4 py-1.5 rounded-full" style={{ background: "rgba(95,218,160,0.1)", border: "1px solid rgba(95,218,160,0.2)", color: "hsl(158 60% 62%)" }}>
                +{result.xpEarned} Knowledge Points
              </div>
            )}
            <div className="flex gap-3">
              <button onClick={() => navigate("/dashboard")} className="flex-1 py-2.5 rounded-xl text-sm" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(220 14% 65%)" }} data-testid="button-dashboard">Dashboard</button>
              <button onClick={() => navigate("/leaderboard")} className="flex-1 py-2.5 rounded-xl text-sm font-semibold btn-elevate" style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }} data-testid="button-leaderboard">Leaderboard</button>
            </div>
          </div>
        </motion.div>
        <BottomNav />
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#1A1A1B" }}>
      {/* Timer bar */}
      <div className="h-0.5" style={{ background: "rgba(255,255,255,0.06)" }}>
        <motion.div animate={{ width: `${((BOSS_TIME - timeLeft) / BOSS_TIME) * 100}%` }} className="h-full" style={{ background: timerColor, transition: "background 0.5s" }} />
      </div>

      <div className="flex items-center justify-between px-5 py-4">
        <span className="text-xs font-semibold tracking-widest" style={{ color: "hsl(158 60% 58%)" }}>MASTERY SPRINT</span>
        <motion.div
          animate={timeLeft <= 10 ? { scale: [1, 1.1, 1] } : {}}
          transition={{ duration: 0.5, repeat: Infinity }}
          className="flex items-center gap-1.5 font-bold"
          style={{ color: timerColor, fontSize: "1.1rem" }}
        >
          <Clock size={15} />{mins}:{secs}
        </motion.div>
        <span className="text-xs" style={{ color: "hsl(240 5% 45%)" }}>{currentIdx + 1}/{questions.length}</span>
      </div>

      <div className="flex-1 px-5 pb-8 flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div key={current.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }} className="flex-1 flex flex-col">
            <span className="text-[10px] font-semibold tracking-widest px-2.5 py-1 rounded-full mb-4 inline-block" style={{ background: "rgba(95,218,160,0.08)", color: "hsl(158 60% 60%)" }}>
              {current.topic.toUpperCase()}
            </span>
            <h2 className="text-base font-semibold leading-relaxed mb-6" style={{ color: "hsl(220 14% 88%)" }}>{current.questionText}</h2>

            <div className="space-y-3 flex-1">
              {current.options.map((opt, i) => {
                const isCorrect = i === current.correctIndex;
                const isSelected = i === selected;
                let bg = "rgba(255,255,255,0.04)";
                let border = "rgba(255,255,255,0.07)";
                let textColor = "hsl(220 14% 80%)";
                if (answered && isCorrect) { bg = "rgba(95,218,160,0.1)"; border = "rgba(95,218,160,0.4)"; textColor = "hsl(158 60% 65%)"; }
                else if (answered && isSelected && !isCorrect) { bg = "rgba(239,68,68,0.07)"; border = "rgba(239,68,68,0.25)"; textColor = "hsl(0 72% 62%)"; }

                return (
                  <motion.button key={i} onClick={() => handleSelect(i)} disabled={answered}
                    whileHover={!answered ? { x: 2 } : {}}
                    className="w-full text-left rounded-xl px-4 py-3 text-sm transition-all flex items-center gap-3"
                    style={{ background: bg, border: `1px solid ${border}`, color: textColor }}
                    data-testid={`option-${i}`}
                  >
                    <span className="w-5 h-5 rounded-full border flex-shrink-0 flex items-center justify-center text-xs font-bold" style={{ borderColor: border, color: textColor }}>
                      {String.fromCharCode(65 + i)}
                    </span>
                    {opt}
                  </motion.button>
                );
              })}
            </div>

            {answered && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
                <div className="rounded-xl p-3.5 mb-3 text-xs leading-snug" style={{
                  background: selected === current.correctIndex ? "rgba(95,218,160,0.07)" : "rgba(239,68,68,0.07)",
                  borderLeft: `2px solid ${selected === current.correctIndex ? "hsl(158 60% 55%)" : "hsl(0 72% 58%)"}`,
                  color: "hsl(220 14% 72%)",
                }}>
                  {current.explanation}
                </div>
                <button onClick={handleNext} className="w-full py-3 rounded-xl font-semibold text-sm btn-elevate" style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }} data-testid="button-next">
                  {currentIdx + 1 >= questions.length ? "Finish" : "Next"}
                </button>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
