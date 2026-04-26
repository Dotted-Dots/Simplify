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
import { Home, Clock, Zap, Trophy, Check, X } from "lucide-react";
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
  const [questionStates, setQuestionStates] = useState<("pending" | "correct" | "wrong")[]>([]);
  const [timeLeft, setTimeLeft] = useState(BOSS_TIME);
  const [result, setResult] = useState<{ rank: number; xpEarned: number; percentage: number } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const generateMutation = useGenerateBossChallenge({
    mutation: {
      onSuccess(data) {
        const qs = data.questions as Question[];
        setQuestions(qs);
        setQuestionStates(new Array(qs.length).fill("pending"));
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
    setQuestionStates(prev => {
      const copy = [...prev];
      copy[currentIdx] = isCorrect ? "correct" : "wrong";
      return copy;
    });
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
  const timerColor = timeLeft <= 30 ? "hsl(0 75% 62%)" : timeLeft <= 60 ? "hsl(38 90% 58%)" : "hsl(191 85% 55%)";

  // ============ INTRO PHASE ============
  if (phase === "intro") {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 pb-24 relative overflow-hidden" style={{ background: "#0d0a18" }}>
        {/* Ambient gradient blobs */}
        <div className="absolute top-10 left-10 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(245,158,66,0.2) 0%, transparent 70%)", filter: "blur(50px)" }} />
        <div className="absolute bottom-20 right-10 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(168,85,247,0.18) 0%, transparent 70%)", filter: "blur(50px)" }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full" style={{ background: "radial-gradient(circle, rgba(20,178,220,0.12) 0%, transparent 70%)", filter: "blur(60px)" }} />

        <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm text-center relative z-10">
          <div className="rounded-3xl p-8 relative overflow-hidden" style={{
            background: "rgba(20,15,35,0.7)",
            backdropFilter: "blur(28px)",
            WebkitBackdropFilter: "blur(28px)",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "0 24px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)",
          }}>
            {/* Animated trophy/star with rings */}
            <div className="relative mx-auto mb-5" style={{ width: 100, height: 100 }}>
              {/* Outer rotating ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-full"
                style={{ border: "1px dashed rgba(245,158,66,0.4)" }}
              />
              {/* Inner pulsing ring */}
              <motion.div
                animate={{ scale: [1, 1.15, 1], opacity: [0.6, 0.3, 0.6] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-3 rounded-full"
                style={{
                  background: "radial-gradient(circle, rgba(245,158,66,0.4) 0%, transparent 70%)",
                  filter: "blur(8px)",
                }}
              />
              {/* Star icon */}
              <motion.div
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <svg width="60" height="60" viewBox="0 0 22 22" fill="none">
                  <defs>
                    <linearGradient id="starGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#fbbf24" />
                      <stop offset="60%" stopColor="#f59e42" />
                      <stop offset="100%" stopColor="#ec4899" />
                    </linearGradient>
                  </defs>
                  <path d="M11 1.5 L13.7 8.3 L21 9.3 L15.5 14.5 L17 21.5 L11 17.8 L5 21.5 L6.5 14.5 L1 9.3 L8.3 8.3 Z"
                    fill="url(#starGrad)" stroke="rgba(255,200,100,0.6)" strokeWidth="0.4" strokeLinejoin="round" />
                </svg>
              </motion.div>
            </div>

            {/* Tag */}
            <span className="inline-block text-[10px] font-bold tracking-widest px-3 py-1 rounded-full mb-3" style={{
              background: "linear-gradient(90deg, rgba(245,158,66,0.18), rgba(236,72,153,0.18))",
              border: "1px solid rgba(245,158,66,0.3)",
              color: "hsl(38 90% 70%)",
            }}>
              MASTERY SPRINT
            </span>

            <h1 className="text-3xl font-bold mb-2" style={{
              background: "linear-gradient(135deg, hsl(38 95% 75%), hsl(15 90% 70%), hsl(320 80% 70%))",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              letterSpacing: "-0.02em",
            }}>
              Ready to sprint?
            </h1>
            <p className="text-sm mb-6" style={{ color: "hsl(240 5% 65%)" }}>
              10 questions · 3 minutes · global ranking
            </p>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-2.5 mb-7">
              {[
                { icon: <Zap size={14} />, label: "Speed", val: "180s", c: "hsl(38 90% 60%)" },
                { icon: <Check size={14} />, label: "Goal", val: "10/10", c: "hsl(158 60% 55%)" },
                { icon: <Trophy size={14} />, label: "Rank", val: "Live", c: "hsl(270 80% 70%)" },
              ].map((stat, i) => (
                <div key={i} className="rounded-xl py-2.5 px-2 flex flex-col items-center gap-1" style={{
                  background: `${stat.c}10`,
                  border: `1px solid ${stat.c}25`,
                }}>
                  <span style={{ color: stat.c }}>{stat.icon}</span>
                  <span className="text-[9px] uppercase tracking-wider" style={{ color: "hsl(240 5% 55%)" }}>{stat.label}</span>
                  <span className="text-xs font-bold" style={{ color: stat.c }}>{stat.val}</span>
                </div>
              ))}
            </div>

            <p className="text-xs mb-6" style={{ color: "hsl(240 5% 50%)" }}>
              Dot mixes questions from everything you've studied.
            </p>

            <div className="flex gap-3">
              <button onClick={() => navigate("/dashboard")}
                className="flex-1 py-3 rounded-xl text-sm font-medium"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(220 14% 70%)" }}
                data-testid="button-back">
                <Home size={14} className="inline mr-1.5" />Back
              </button>
              <motion.button
                onClick={() => { setPhase("loading"); generateMutation.mutate({}); }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="flex-[1.4] py-3 rounded-xl font-bold text-sm"
                style={{
                  background: "linear-gradient(135deg, hsl(38 95% 60%), hsl(15 90% 60%), hsl(320 80% 60%))",
                  color: "white",
                  boxShadow: "0 8px 24px rgba(245,158,66,0.4)",
                }}
                data-testid="button-start">
                Start Sprint →
              </motion.button>
            </div>
          </div>
        </motion.div>
        <BottomNav />
      </div>
    );
  }

  // ============ LOADING PHASE ============
  if (phase === "loading") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5 relative overflow-hidden" style={{ background: "#0d0a18" }}>
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(245,158,66,0.15) 0%, transparent 70%)", filter: "blur(50px)" }} />
        </div>

        <div className="relative w-16 h-16">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 rounded-full border-2 border-transparent"
            style={{ borderTopColor: "hsl(38 90% 60%)", borderRightColor: "hsl(320 80% 60%)" }} />
          <motion.div animate={{ rotate: -360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="absolute inset-2 rounded-full border-2 border-transparent"
            style={{ borderBottomColor: "hsl(270 80% 60%)", borderLeftColor: "hsl(191 85% 55%)" }} />
        </div>
        <p className="text-xs tracking-[0.3em] font-semibold" style={{ color: "hsl(240 5% 60%)" }}>PREPARING SPRINT</p>
      </div>
    );
  }

  // ============ DONE PHASE ============
  if (phase === "done") {
    const pct = result?.percentage ?? 0;
    const greatJob = pct >= 80;
    const okJob = pct >= 50;
    const accentColor = greatJob ? "hsl(158 60% 55%)" : okJob ? "hsl(38 90% 60%)" : "hsl(0 70% 62%)";

    return (
      <div className="min-h-screen flex items-center justify-center px-4 pb-24 relative overflow-hidden" style={{ background: "#0d0a18" }}>
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-10 left-10 w-72 h-72 rounded-full" style={{ background: `radial-gradient(circle, ${accentColor}33 0%, transparent 70%)`, filter: "blur(50px)" }} />
          <div className="absolute bottom-10 right-10 w-72 h-72 rounded-full" style={{ background: `radial-gradient(circle, ${accentColor}26 0%, transparent 70%)`, filter: "blur(50px)" }} />
        </div>

        {/* Confetti burst */}
        {greatJob && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {Array.from({ length: 12 }).map((_, i) => (
              <motion.div
                key={i}
                initial={{ x: 0, y: 0, opacity: 0 }}
                animate={{
                  x: Math.cos((i / 12) * Math.PI * 2) * 200,
                  y: Math.sin((i / 12) * Math.PI * 2) * 200,
                  opacity: [0, 1, 0],
                }}
                transition={{ duration: 1.4, delay: 0.2, ease: "easeOut" }}
                className="absolute w-2 h-2 rounded-full"
                style={{ background: ["hsl(38 90% 60%)", "hsl(320 80% 65%)", "hsl(191 85% 55%)", "hsl(158 60% 55%)"][i % 4] }}
              />
            ))}
          </div>
        )}

        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm text-center relative z-10">
          <div className="rounded-3xl p-8" style={{
            background: "rgba(20,15,35,0.7)",
            backdropFilter: "blur(28px)",
            WebkitBackdropFilter: "blur(28px)",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow: `0 24px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)`,
          }}>
            <motion.div
              animate={greatJob ? { rotate: [0, -10, 10, -8, 8, -4, 0], y: [0, -6, 0] } : { y: [0, -3, 0] }}
              transition={greatJob ? { duration: 1.2, repeat: Infinity, repeatDelay: 1.5 } : { duration: 2.5, repeat: Infinity }}
              className="inline-block"
            >
              <PipAvatar size={64} mode={greatJob ? "happy" : "idle"} />
            </motion.div>

            <div className="text-5xl font-bold mt-3 mb-1" style={{
              background: `linear-gradient(135deg, ${accentColor}, hsl(320 80% 65%))`,
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              letterSpacing: "-0.03em",
            }}>
              {Math.round(pct)}%
            </div>
            <p className="text-base font-semibold mb-1" style={{ color: "hsl(220 14% 85%)" }}>{score} / {questions.length} correct</p>
            <p className="text-xs mb-5" style={{ color: "hsl(240 5% 50%)" }}>
              {greatJob ? "Outstanding sprint." : okJob ? "Solid work — keep going." : "More practice and you'll crush it."}
            </p>

            {result && (
              <div className="grid grid-cols-2 gap-2.5 mb-5">
                <div className="rounded-xl py-3 px-2" style={{ background: "rgba(245,158,66,0.1)", border: "1px solid rgba(245,158,66,0.25)" }}>
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <Trophy size={12} style={{ color: "hsl(38 90% 65%)" }} />
                    <span className="text-[9px] uppercase tracking-wider font-semibold" style={{ color: "hsl(38 90% 65%)" }}>Rank</span>
                  </div>
                  <p className="text-lg font-bold" style={{ color: "hsl(38 95% 72%)" }}>#{result.rank}</p>
                </div>
                <div className="rounded-xl py-3 px-2" style={{ background: "rgba(168,85,247,0.1)", border: "1px solid rgba(168,85,247,0.25)" }}>
                  <div className="flex items-center justify-center gap-1 mb-0.5">
                    <Zap size={12} style={{ color: "hsl(270 80% 70%)" }} />
                    <span className="text-[9px] uppercase tracking-wider font-semibold" style={{ color: "hsl(270 80% 70%)" }}>KP Earned</span>
                  </div>
                  <p className="text-lg font-bold" style={{ color: "hsl(270 80% 78%)" }}>+{result.xpEarned}</p>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => navigate("/dashboard")}
                className="flex-1 py-3 rounded-xl text-sm font-medium"
                style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(220 14% 70%)" }}
                data-testid="button-dashboard">Dashboard</button>
              <motion.button
                onClick={() => navigate("/leaderboard")}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="flex-1 py-3 rounded-xl font-bold text-sm"
                style={{
                  background: "linear-gradient(135deg, hsl(38 95% 60%), hsl(320 80% 60%))",
                  color: "white",
                  boxShadow: "0 8px 24px rgba(245,158,66,0.35)",
                }}
                data-testid="button-leaderboard">
                Leaderboard
              </motion.button>
            </div>
          </div>
        </motion.div>
        <BottomNav />
      </div>
    );
  }

  // ============ PLAYING PHASE ============
  if (!current) return null;

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden" style={{ background: "#0d0a18" }}>
      {/* Ambient blobs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(245,158,66,0.08) 0%, transparent 70%)", filter: "blur(50px)" }} />
        <div className="absolute bottom-0 right-0 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(168,85,247,0.1) 0%, transparent 70%)", filter: "blur(50px)" }} />
      </div>

      {/* Timer progress bar */}
      <div className="h-1 relative z-10" style={{ background: "rgba(255,255,255,0.04)" }}>
        <motion.div
          animate={{ width: `${((BOSS_TIME - timeLeft) / BOSS_TIME) * 100}%` }}
          className="h-full"
          style={{
            background: `linear-gradient(90deg, ${timerColor}, ${timerColor}cc)`,
            boxShadow: `0 0 8px ${timerColor}`,
            transition: "background 0.5s",
          }}
        />
      </div>

      <div className="flex items-center justify-between px-5 py-4 relative z-10">
        <span className="text-[10px] font-bold tracking-[0.25em]" style={{
          background: "linear-gradient(90deg, hsl(38 90% 65%), hsl(320 80% 65%))",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}>
          MASTERY SPRINT
        </span>
        <motion.div
          animate={timeLeft <= 10 ? { scale: [1, 1.12, 1] } : {}}
          transition={{ duration: 0.5, repeat: Infinity }}
          className="flex items-center gap-1.5 font-bold px-3 py-1 rounded-full"
          style={{
            color: timerColor,
            background: `${timerColor}15`,
            border: `1px solid ${timerColor}30`,
            fontSize: "0.95rem",
          }}
        >
          <Clock size={13} />{mins}:{secs}
        </motion.div>
        <span className="text-xs font-semibold" style={{ color: "hsl(240 5% 60%)" }}>{currentIdx + 1}/{questions.length}</span>
      </div>

      {/* Question state dots */}
      <div className="px-5 pb-3 flex gap-1 relative z-10">
        {questionStates.map((state, i) => (
          <div
            key={i}
            className="flex-1 h-1 rounded-full"
            style={{
              background:
                i === currentIdx ? "hsl(38 90% 60%)" :
                state === "correct" ? "hsl(158 60% 55%)" :
                state === "wrong" ? "hsl(0 70% 60%)" :
                "rgba(255,255,255,0.08)",
              boxShadow: i === currentIdx ? "0 0 6px hsl(38 90% 60%)" : "none",
            }}
          />
        ))}
      </div>

      <div className="flex-1 px-5 pb-8 flex flex-col relative z-10">
        <AnimatePresence mode="wait">
          <motion.div key={current.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }} className="flex-1 flex flex-col">
            <span className="text-[10px] font-bold tracking-widest px-3 py-1 rounded-full mb-4 inline-block self-start" style={{
              background: "linear-gradient(90deg, rgba(245,158,66,0.15), rgba(236,72,153,0.15))",
              border: "1px solid rgba(245,158,66,0.3)",
              color: "hsl(38 90% 70%)",
            }}>
              {current.topic.toUpperCase()}
            </span>
            <h2 className="text-lg font-semibold leading-relaxed mb-6" style={{ color: "hsl(220 14% 92%)" }}>{current.questionText}</h2>

            <div className="space-y-2.5 flex-1">
              {current.options.map((opt, i) => {
                const isCorrect = i === current.correctIndex;
                const isSelected = i === selected;
                let bg = "rgba(255,255,255,0.04)";
                let border = "rgba(255,255,255,0.07)";
                let textColor = "hsl(220 14% 82%)";
                let icon = null;
                if (answered && isCorrect) {
                  bg = "rgba(91,212,156,0.12)";
                  border = "rgba(91,212,156,0.4)";
                  textColor = "hsl(158 65% 65%)";
                  icon = <Check size={14} style={{ color: "hsl(158 65% 65%)" }} />;
                }
                else if (answered && isSelected && !isCorrect) {
                  bg = "rgba(239,68,68,0.1)";
                  border = "rgba(239,68,68,0.35)";
                  textColor = "hsl(0 75% 68%)";
                  icon = <X size={14} style={{ color: "hsl(0 75% 68%)" }} />;
                }

                return (
                  <motion.button key={i} onClick={() => handleSelect(i)} disabled={answered}
                    whileHover={!answered ? { x: 3 } : {}}
                    whileTap={!answered ? { scale: 0.98 } : {}}
                    className="w-full text-left rounded-xl px-4 py-3.5 text-sm transition-all flex items-center gap-3"
                    style={{
                      background: bg,
                      border: `1px solid ${border}`,
                      color: textColor,
                      backdropFilter: "blur(12px)",
                      WebkitBackdropFilter: "blur(12px)",
                    }}
                    data-testid={`option-${i}`}
                  >
                    <span className="w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold" style={{
                      background: answered && isCorrect ? "rgba(91,212,156,0.2)" : answered && isSelected ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.06)",
                      color: textColor,
                      border: `1px solid ${border}`,
                    }}>
                      {icon ?? String.fromCharCode(65 + i)}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </motion.button>
                );
              })}
            </div>

            {answered && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
                <div className="rounded-xl p-4 mb-3 text-xs leading-relaxed" style={{
                  background: selected === current.correctIndex ? "rgba(91,212,156,0.07)" : "rgba(239,68,68,0.07)",
                  borderLeft: `3px solid ${selected === current.correctIndex ? "hsl(158 60% 55%)" : "hsl(0 70% 60%)"}`,
                  color: "hsl(220 14% 78%)",
                }}>
                  {current.explanation}
                </div>
                <motion.button
                  onClick={handleNext}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-3.5 rounded-xl font-bold text-sm"
                  style={{
                    background: "linear-gradient(135deg, hsl(38 95% 60%), hsl(15 90% 60%), hsl(320 80% 60%))",
                    color: "white",
                    boxShadow: "0 8px 24px rgba(245,158,66,0.35)",
                  }}
                  data-testid="button-next"
                >
                  {currentIdx + 1 >= questions.length ? "Finish Sprint →" : "Next →"}
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
