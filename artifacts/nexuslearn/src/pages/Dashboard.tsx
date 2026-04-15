import { useEffect } from "react";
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
import { Zap, Trophy, Flame, BookOpen, Target, LogOut } from "lucide-react";

function XpBar({ xp, level }: { xp: number; level: number }) {
  const xpForLevel = (l: number) => l * l * 100;
  const current = xp - xpForLevel(level - 1);
  const needed = xpForLevel(level) - xpForLevel(level - 1);
  const pct = Math.min(100, Math.round((current / needed) * 100));

  return (
    <div>
      <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
        <span>Level {level}</span>
        <span>{current} / {needed} XP</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="h-full rounded-full"
          style={{ background: "linear-gradient(90deg, hsl(180 100% 50%), hsl(270 100% 60%))" }}
        />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!isLoggedIn()) navigate("/login");
  }, [navigate]);

  const { data: user, isLoading: userLoading } = useGetCurrentUser({
    query: { queryKey: getGetCurrentUserQueryKey() },
  });
  const { data: progress } = useGetUserProgress({
    query: { queryKey: getGetUserProgressQueryKey() },
  });
  const { data: topics } = useGetTopicHistory({
    query: { queryKey: getGetTopicHistoryQueryKey() },
  });
  const { data: weakSpots } = useGetWeakSpots({
    query: { queryKey: getGetWeakSpotsQueryKey() },
  });

  function handleLogout() {
    clearToken();
    navigate("/");
  }

  if (userLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-primary font-bold tracking-widest text-sm"
        >
          LOADING...
        </motion.div>
      </div>
    );
  }

  const accuracyPct = progress ? Math.round(progress.overallAccuracy * 100) : 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(ellipse at 80% 10%, hsl(270 100% 60% / 0.06) 0%, transparent 50%),
            radial-gradient(ellipse at 10% 90%, hsl(180 100% 50% / 0.05) 0%, transparent 50%)`,
        }}
      />

      {/* Nav */}
      <nav className="sticky top-0 z-20 border-b border-border backdrop-blur-sm" style={{ background: "hsl(240 10% 4% / 0.9)" }}>
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <span className="text-lg font-black tracking-wider" style={{ color: "hsl(180 100% 50%)" }}>SIMPLIFY</span>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/leaderboard")}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5"
              data-testid="link-leaderboard"
            >
              <Trophy size={15} /> Leaderboard
            </button>
            <button
              onClick={handleLogout}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5"
              data-testid="button-logout"
            >
              <LogOut size={15} /> Logout
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 py-8 relative z-10">
        {/* Hero stats */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl font-black mb-1">
            Hey, <span style={{ color: "hsl(180 100% 50%)" }}>{user?.username}</span>
          </h1>
          <p className="text-muted-foreground text-sm mb-6">Studying: <span className="text-foreground font-semibold">{user?.weeklyTopic}</span></p>
          <XpBar xp={user?.totalXp ?? 0} level={user?.level ?? 1} />
        </motion.div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { icon: Zap, label: "Total XP", value: user?.totalXp?.toLocaleString() ?? "0", color: "hsl(180 100% 50%)" },
            { icon: Flame, label: "Streak", value: `${user?.streak ?? 0} days`, color: "hsl(30 100% 55%)" },
            { icon: BookOpen, label: "Topics", value: progress?.topicsStudied ?? 0, color: "hsl(270 100% 60%)" },
            { icon: Target, label: "Accuracy", value: `${accuracyPct}%`, color: "hsl(140 70% 50%)" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rounded-xl border border-border p-4"
              style={{ background: "hsl(240 10% 6%)" }}
            >
              <stat.icon size={18} style={{ color: stat.color }} className="mb-2" />
              <div className="text-2xl font-black" style={{ color: stat.color }}>{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          <motion.button
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate("/study")}
            className="rounded-xl p-6 text-left border border-transparent"
            style={{
              background: "linear-gradient(135deg, hsl(180 100% 50% / 0.15), hsl(180 100% 50% / 0.05))",
              borderColor: "hsl(180 100% 50% / 0.3)",
              boxShadow: "0 0 30px hsl(180 100% 50% / 0.1)",
            }}
            data-testid="button-study"
          >
            <Zap size={24} className="mb-3" style={{ color: "hsl(180 100% 50%)" }} />
            <h3 className="font-black text-lg mb-1" style={{ color: "hsl(180 100% 50%)" }}>Study Now</h3>
            <p className="text-sm text-muted-foreground">5 AI puzzles on {user?.weeklyTopic ?? "your topic"}</p>
          </motion.button>

          <motion.button
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.25 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate("/boss")}
            className="rounded-xl p-6 text-left border border-transparent"
            style={{
              background: "linear-gradient(135deg, hsl(270 100% 60% / 0.15), hsl(270 100% 60% / 0.05))",
              borderColor: "hsl(270 100% 60% / 0.3)",
              boxShadow: "0 0 30px hsl(270 100% 60% / 0.1)",
            }}
            data-testid="button-boss"
          >
            <Trophy size={24} className="mb-3" style={{ color: "hsl(270 100% 60%)" }} />
            <h3 className="font-black text-lg mb-1" style={{ color: "hsl(270 100% 60%)" }}>Boss Challenge</h3>
            <p className="text-sm text-muted-foreground">10 questions, 3 minutes, global ranking</p>
          </motion.button>
        </div>

        {/* Topic skill tree */}
        {topics && topics.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="mb-8">
            <h2 className="text-lg font-black mb-4 tracking-wide">Your Skill Tree</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {topics.map((t, i) => {
                const pct = Math.round(t.accuracy * 100);
                const color = pct >= 80 ? "hsl(140 70% 50%)" : pct >= 50 ? "hsl(180 100% 50%)" : "hsl(30 100% 55%)";
                return (
                  <motion.div
                    key={t.topic}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.06 }}
                    className="rounded-xl border border-border p-4"
                    style={{ background: "hsl(240 10% 6%)" }}
                    data-testid={`card-topic-${i}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-sm truncate pr-2">{t.topic}</span>
                      <span className="text-xs font-bold shrink-0" style={{ color }}>Lv.{t.level}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden mb-1.5">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.8, delay: 0.4 + i * 0.06 }}
                        className="h-full rounded-full"
                        style={{ background: color }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{t.correctAnswers}/{t.totalAnswered} correct</span>
                      <span style={{ color }}>{pct}%</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Weak spots */}
        {weakSpots && weakSpots.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
            <h2 className="text-lg font-black mb-4 tracking-wide">
              <span style={{ color: "hsl(30 100% 55%)" }}>Weak Spots</span> — AI will level these up
            </h2>
            <div className="flex flex-wrap gap-2">
              {weakSpots.map(w => (
                <span
                  key={w.topic}
                  className="text-xs px-3 py-1.5 rounded-full border"
                  style={{
                    borderColor: "hsl(30 100% 55% / 0.4)",
                    background: "hsl(30 100% 55% / 0.08)",
                    color: "hsl(30 100% 65%)",
                  }}
                  data-testid={`badge-weak-${w.topic}`}
                >
                  {w.topic} — {Math.round(w.accuracy * 100)}%
                </span>
              ))}
            </div>
          </motion.div>
        )}

        {topics?.length === 0 && !userLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-16 text-muted-foreground"
          >
            <BookOpen size={40} className="mx-auto mb-4 opacity-30" />
            <p className="font-semibold mb-2">No topics studied yet</p>
            <p className="text-sm">Hit Study Now to generate your first AI puzzles!</p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
