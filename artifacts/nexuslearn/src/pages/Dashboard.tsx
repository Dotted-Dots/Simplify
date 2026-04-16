import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import {
  useGetCurrentUser,
  useGetUserProgress,
  useGetTopicHistory,
  useGetWeakSpots,
  getGetCurrentUserQueryKey,
  getGetUserProgressQueryKey,
  getGetTopicHistoryQueryKey,
  getGetWeakSpotsQueryKey,
} from "@workspace/api-client-react";
import { clearToken, isLoggedIn } from "@/lib/auth";
import BottomNav from "@/components/BottomNav";
import { LogOut, ChevronDown, ChevronUp } from "lucide-react";

function KPBar({ kp, level }: { kp: number; level: number }) {
  const xpForLevel = (l: number) => l * l * 100;
  const current = kp - xpForLevel(level - 1);
  const needed = xpForLevel(level) - xpForLevel(level - 1);
  const pct = Math.min(100, Math.round((current / needed) * 100));
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5" style={{ color: "hsl(240 5% 50%)" }}>
        <span>Level {level}</span>
        <span>{current} / {needed} KP</span>
      </div>
      <div className="h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="h-full rounded-full"
          style={{ background: "linear-gradient(90deg, hsl(158 60% 55%), hsl(191 85% 58%))" }}
        />
      </div>
    </div>
  );
}

function ModuleCard({ topic, accuracy, level, totalAnswered, correctAnswers, onStudy }: {
  topic: string; accuracy: number; level: number; totalAnswered: number; correctAnswers: number; onStudy: () => void;
}) {
  const pct = Math.round(accuracy * 100);
  const barColor = pct >= 80 ? "hsl(158 60% 55%)" : pct >= 50 ? "hsl(191 85% 55%)" : "hsl(38 90% 58%)";
  return (
    <motion.div
      whileHover={{ y: -2 }}
      onClick={onStudy}
      className="rounded-2xl p-5 cursor-pointer transition-all"
      style={{
        background: "rgba(255,255,255,0.04)",
        border: "1px solid rgba(255,255,255,0.07)",
        boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
      }}
      data-testid="module-card"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="font-semibold text-sm mb-0.5" style={{ color: "hsl(220 14% 85%)" }}>{topic}</p>
          <p className="text-xs" style={{ color: "hsl(240 5% 45%)" }}>Level {level} · {totalAnswered} questions</p>
        </div>
        <span
          className="text-xs font-semibold px-2 py-0.5 rounded-full"
          style={{ background: `${barColor}18`, color: barColor }}
        >
          {pct}%
        </span>
      </div>
      <div className="h-1 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="h-full rounded-full"
          style={{ background: barColor, boxShadow: `0 0 8px ${barColor}60` }}
        />
      </div>
    </motion.div>
  );
}

export default function Dashboard() {
  const [, navigate] = useLocation();
  const [showStats, setShowStats] = useState(false);

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const { data: user, isLoading } = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey() } });
  const { data: progress } = useGetUserProgress({ query: { queryKey: getGetUserProgressQueryKey() } });
  const { data: topics } = useGetTopicHistory({ query: { queryKey: getGetTopicHistoryQueryKey() } });
  const { data: weakSpots } = useGetWeakSpots({ query: { queryKey: getGetWeakSpotsQueryKey() } });

  function handleLogout() { clearToken(); navigate("/"); }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#1A1A1B" }}>
        <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity }}
          className="text-xs tracking-widest font-medium" style={{ color: "hsl(191 85% 48%)" }}>
          LOADING
        </motion.div>
      </div>
    );
  }

  const accuracyPct = progress ? Math.round(progress.overallAccuracy * 100) : 0;

  return (
    <div className="min-h-screen pb-20" style={{ background: "#1A1A1B" }}>
      <div className="fixed inset-0 pointer-events-none" style={{
        background: "radial-gradient(ellipse 70% 40% at 50% -5%, rgba(20,178,220,0.04) 0%, transparent 60%)",
      }} />

      {/* Header */}
      <header className="sticky top-0 z-20 px-5 pt-6 pb-4" style={{ background: "rgba(26,26,27,0.85)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" }}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-xs font-medium mb-0.5" style={{ color: "hsl(240 5% 45%)" }}>
              {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
            </p>
            <h1 className="text-xl font-semibold" style={{ color: "hsl(220 14% 88%)" }}>
              Hey, <span style={{ color: "hsl(191 85% 55%)" }}>{user?.username}</span>
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs" style={{ color: "hsl(240 5% 45%)" }}>Knowledge Points</p>
              <p className="text-sm font-bold" style={{ color: "hsl(191 85% 55%)" }}>{user?.totalXp?.toLocaleString() ?? "0"}</p>
            </div>
            <button onClick={handleLogout} className="p-2 rounded-lg transition-all" style={{ color: "hsl(240 5% 45%)" }} data-testid="button-logout">
              <LogOut size={16} />
            </button>
          </div>
        </div>
        <KPBar kp={user?.totalXp ?? 0} level={user?.level ?? 1} />
      </header>

      <div className="px-5 pt-5 relative z-10 space-y-5">

        {/* Focus session CTA */}
        <motion.button
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate("/study")}
          className="w-full rounded-2xl p-5 text-left btn-elevate"
          style={{
            background: "linear-gradient(135deg, hsl(158 55% 22%), hsl(191 70% 20%))",
            border: "1px solid rgba(20,178,220,0.2)",
          }}
          data-testid="button-focus-session"
        >
          <p className="text-xs font-medium mb-1" style={{ color: "hsl(191 85% 55%)", letterSpacing: "0.08em" }}>READY?</p>
          <p className="text-lg font-semibold" style={{ color: "hsl(220 14% 90%)" }}>Begin Focus Session</p>
          <p className="text-sm mt-1" style={{ color: "hsl(240 5% 55%)" }}>
            {user?.weeklyTopic ? `5 AI puzzles · ${user.weeklyTopic}` : "5 AI-generated puzzles on your topic"}
          </p>
        </motion.button>

        {/* Module cards */}
        {topics && topics.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
            <h2 className="text-xs font-semibold tracking-widest mb-3" style={{ color: "hsl(240 5% 45%)" }}>YOUR MODULES</h2>
            <div className="space-y-3">
              {topics.map((t, i) => (
                <motion.div
                  key={t.topic}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.06 }}
                >
                  <ModuleCard
                    topic={t.topic}
                    accuracy={t.accuracy}
                    level={t.level}
                    totalAnswered={t.totalAnswered}
                    correctAnswers={t.correctAnswers}
                    onStudy={() => navigate("/study")}
                  />
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Detailed stats toggle */}
        {progress && (
          <div>
            <button
              onClick={() => setShowStats(s => !s)}
              className="w-full flex items-center justify-between py-3 text-sm transition-all"
              style={{ color: "hsl(240 5% 50%)" }}
              data-testid="button-toggle-stats"
            >
              <span className="text-xs font-semibold tracking-widest">DETAILED PROGRESS</span>
              {showStats ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showStats && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="grid grid-cols-2 gap-3 pb-2"
              >
                {[
                  { label: "Overall Accuracy", value: `${accuracyPct}%` },
                  { label: "Topics Studied", value: progress.topicsStudied },
                  { label: "Streak", value: `${user?.streak ?? 0} days` },
                  { label: "Sessions", value: progress.totalAnswered ?? 0 },
                ].map(s => (
                  <div
                    key={s.label}
                    className="rounded-xl p-4"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}
                  >
                    <p className="text-xl font-bold mb-0.5" style={{ color: "hsl(220 14% 85%)" }}>{s.value}</p>
                    <p className="text-xs" style={{ color: "hsl(240 5% 45%)" }}>{s.label}</p>
                  </div>
                ))}
              </motion.div>
            )}
          </div>
        )}

        {/* Weak spots */}
        {weakSpots && weakSpots.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
            <h2 className="text-xs font-semibold tracking-widest mb-3" style={{ color: "hsl(240 5% 45%)" }}>NEEDS WORK</h2>
            <div className="flex flex-wrap gap-2">
              {weakSpots.map(w => (
                <span
                  key={w.topic}
                  className="text-xs px-3 py-1.5 rounded-full"
                  style={{ background: "rgba(251,146,60,0.08)", border: "1px solid rgba(251,146,60,0.2)", color: "hsl(38 90% 65%)" }}
                >
                  {w.topic} · {Math.round(w.accuracy * 100)}%
                </span>
              ))}
            </div>
          </motion.div>
        )}

        {/* Empty state */}
        {topics?.length === 0 && !isLoading && (
          <div className="text-center py-16">
            <p className="text-sm font-medium mb-2" style={{ color: "hsl(220 14% 60%)" }}>No sessions yet</p>
            <p className="text-xs" style={{ color: "hsl(240 5% 40%)" }}>Hit Begin Focus Session to get started.</p>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
