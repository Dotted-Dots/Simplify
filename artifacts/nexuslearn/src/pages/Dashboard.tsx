import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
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
import { isLoggedIn } from "@/lib/auth";
import BottomNav from "@/components/BottomNav";
import { Settings as SettingsIcon, Flame, Target, Sparkles, BookOpen, ArrowRight, Check } from "lucide-react";

const SUBJECT_COLORS = {
  chemistry: { from: "hsl(191 85% 55%)", to: "hsl(220 70% 60%)", icon: "🧪", label: "Chemistry" },
  physics:   { from: "hsl(38 90% 60%)",  to: "hsl(15 85% 60%)",  icon: "⚛️", label: "Physics" },
  biology:   { from: "hsl(158 60% 55%)", to: "hsl(180 50% 50%)", icon: "🧬", label: "Biology" },
  math:      { from: "hsl(270 80% 65%)", to: "hsl(320 80% 65%)", icon: "📐", label: "Maths" },
  english:   { from: "hsl(330 75% 65%)", to: "hsl(280 75% 65%)", icon: "📖", label: "English" },
  general:   { from: "hsl(320 80% 65%)", to: "hsl(270 80% 65%)", icon: "✨", label: "STEM" },
} as const;

function detectSubject(topic: string): keyof typeof SUBJECT_COLORS {
  const t = topic.toLowerCase();
  if (t.startsWith("english language") || t.startsWith("english literature")) return "english";
  if (/(ionic|atom|chemistry|bond|reaction|periodic|acid|electron|molecule|element|compound)/.test(t)) return "chemistry";
  if (/(force|wave|physics|circuit|electric|gravity|motion|energy|magnet|light|optics|mechanic)/.test(t)) return "physics";
  if (/(cell|biology|genetic|photo|enzyme|organ|dna|evolution|ecosystem|respiration|protein)/.test(t)) return "biology";
  if (/(quadratic|trig|math|algebra|calc|geometry|equation|graph|fraction|number|stat)/.test(t)) return "math";
  return "general";
}

async function completeTopicRequest(topic: string): Promise<boolean> {
  const token = localStorage.getItem("nexuslearn_token");
  try {
    const res = await fetch("/api/progress/complete-topic", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ topic }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function KPBar({ kp, level }: { kp: number; level: number }) {
  const xpForLevel = (l: number) => l * l * 100;
  const current = kp - xpForLevel(level - 1);
  const needed = xpForLevel(level) - xpForLevel(level - 1);
  const pct = Math.min(100, Math.round((current / needed) * 100));
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5" style={{ color: "hsl(240 5% 50%)" }}>
        <span>Level {level}</span>
        <span>{Math.max(0, current)} / {needed} KP</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 1.2, ease: "easeOut" }}
          className="h-full rounded-full"
          style={{ background: "linear-gradient(90deg, hsl(270 80% 70%), hsl(191 85% 55%), hsl(320 80% 70%))" }}
        />
      </div>
    </div>
  );
}

function StatPill({ icon, value, label, color, big = false }: {
  icon: React.ReactNode; value: string | number; label: string; color: string; big?: boolean;
}) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      className={`rounded-2xl ${big ? "p-5" : "p-4"} relative overflow-hidden`}
      style={{
        background: `linear-gradient(135deg, ${color}20, ${color}08)`,
        border: `1px solid ${color}30`,
        boxShadow: `0 4px 20px ${color}10`,
      }}
    >
      <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full opacity-30"
        style={{ background: `radial-gradient(circle, ${color}, transparent 70%)` }} />
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-2">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: `${color}25`, color }}>
            {icon}
          </div>
        </div>
        <p className={`font-bold leading-none mb-1 ${big ? "text-3xl" : "text-2xl"}`} style={{ color }}>{value}</p>
        <p className="text-[11px] font-medium" style={{ color: "hsl(240 5% 60%)" }}>{label}</p>
      </div>
    </motion.div>
  );
}

function ModuleTile({ topic, accuracy, level, totalAnswered, onStudy, onComplete }: {
  topic: string; accuracy: number; level: number; totalAnswered: number;
  onStudy: () => void; onComplete: () => void;
}) {
  const subject = SUBJECT_COLORS[detectSubject(topic)];
  const pct = Math.round(accuracy * 100);
  const [confirming, setConfirming] = useState(false);
  const [working, setWorking] = useState(false);

  return (
    <motion.div
      whileHover={{ y: -2, scale: 1.005 }}
      className="rounded-2xl p-4 relative overflow-hidden group"
      style={{
        background: `linear-gradient(135deg, ${subject.from}18, ${subject.to}08)`,
        border: `1px solid ${subject.from}30`,
        boxShadow: `0 4px 20px ${subject.from}10`,
      }}
      data-testid="module-card"
    >
      <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-25"
        style={{ background: `radial-gradient(circle, ${subject.from}, transparent 70%)` }} />
      <div className="relative z-10 flex items-center gap-3">
        <button
          onClick={onStudy}
          className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0 cursor-pointer"
          style={{ background: `linear-gradient(135deg, ${subject.from}, ${subject.to})` }}
          aria-label={`Study ${topic}`}
        >
          {subject.icon}
        </button>
        <button onClick={onStudy} className="flex-1 min-w-0 text-left cursor-pointer">
          <p className="font-semibold text-sm truncate" style={{ color: "hsl(220 14% 90%)" }}>{topic}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-[10px] font-medium" style={{ color: "hsl(240 5% 55%)" }}>
              Level {level} · {totalAnswered} qs
            </span>
            <span className="text-[10px] font-bold" style={{ color: subject.from }}>
              {pct}%
            </span>
          </div>
          <div className="h-1 mt-1.5 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
            <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: "easeOut" }}
              className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${subject.from}, ${subject.to})` }} />
          </div>
        </button>
        {/* Complete-topic button */}
        {!confirming ? (
          <button
            onClick={(e) => { e.stopPropagation(); setConfirming(true); }}
            className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-all"
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "hsl(158 65% 65%)",
            }}
            aria-label="Mark complete"
            title="Mark complete"
            data-testid={`button-complete-${topic}`}
          >
            <Check size={14} />
          </button>
        ) : (
          <div className="flex-shrink-0 flex items-center gap-1.5">
            <button
              onClick={async (e) => {
                e.stopPropagation();
                setWorking(true);
                await onComplete();
                setWorking(false);
                setConfirming(false);
              }}
              disabled={working}
              className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg"
              style={{
                background: working ? "rgba(91,212,156,0.4)" : "linear-gradient(90deg, hsl(158 65% 50%), hsl(180 50% 50%))",
                color: "white",
              }}
              data-testid={`button-confirm-complete-${topic}`}
            >
              {working ? "..." : "Done"}
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); setConfirming(false); }}
              className="text-[10px] font-medium px-2 py-1.5 rounded-lg"
              style={{ color: "hsl(240 5% 60%)" }}
              data-testid={`button-cancel-complete-${topic}`}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

export default function Dashboard() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const { data: user, isLoading } = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey() } });
  const { data: progress } = useGetUserProgress({ query: { queryKey: getGetUserProgressQueryKey() } });
  const { data: topics } = useGetTopicHistory({ query: { queryKey: getGetTopicHistoryQueryKey() } });
  const { data: weakSpots } = useGetWeakSpots({ query: { queryKey: getGetWeakSpotsQueryKey() } });

  const handleCompleteTopic = async (topic: string) => {
    const ok = await completeTopicRequest(topic);
    if (ok) {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: getGetTopicHistoryQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getGetWeakSpotsQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() }),
        queryClient.invalidateQueries({ queryKey: getGetUserProgressQueryKey() }),
      ]);
    }
  };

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
  const featuredTopic = user?.weeklyTopic || (topics && topics[0]?.topic) || "STEM";
  const featuredSubject = SUBJECT_COLORS[detectSubject(featuredTopic)];

  return (
    <div className="min-h-screen pb-24" style={{ background: "#1A1A1B" }}>
      {/* Ambient color blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-20 -left-20 w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(168,85,247,0.10) 0%, transparent 70%)", filter: "blur(40px)" }} />
        <div className="absolute top-40 -right-20 w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(20,178,220,0.10) 0%, transparent 70%)", filter: "blur(40px)" }} />
        <div className="absolute bottom-40 left-1/3 w-[300px] h-[300px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(236,72,153,0.06) 0%, transparent 70%)", filter: "blur(40px)" }} />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-20 px-5 pt-5 pb-4" style={{ background: "rgba(26,26,27,0.85)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" }}>
        {/* Simplify wordmark — centered */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex justify-center mb-4"
        >
          <h1
            className="logo-script text-3xl"
            style={{
              background: "linear-gradient(135deg, hsl(270 80% 75%), hsl(191 85% 65%), hsl(320 80% 70%))",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              filter: "drop-shadow(0 2px 12px rgba(168,85,247,0.35))",
            }}
            data-testid="brand-simplify"
          >
            Simplify
          </h1>
        </motion.div>

        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[10px] font-semibold tracking-widest mb-0.5" style={{ color: "hsl(240 5% 50%)" }}>
              {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }).toUpperCase()}
            </p>
            <h1 className="text-xl font-semibold" style={{ color: "hsl(220 14% 88%)" }}>
              Hey,{" "}
              <span style={{
                background: "linear-gradient(135deg, hsl(270 80% 70%), hsl(191 85% 60%))",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}>{user?.username}</span>
            </h1>
          </div>
          <motion.button
            onClick={() => navigate("/settings")}
            whileHover={{ scale: 1.05, rotate: 30 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="w-10 h-10 rounded-xl flex items-center justify-center transition-all"
            style={{
              background: "linear-gradient(135deg, rgba(168,85,247,0.18), rgba(20,178,220,0.12))",
              border: "1px solid rgba(168,85,247,0.25)",
              color: "hsl(270 80% 78%)",
              boxShadow: "0 4px 16px rgba(168,85,247,0.18)",
            }}
            aria-label="Settings"
            data-testid="button-settings"
          >
            <SettingsIcon size={16} />
          </motion.button>
        </div>
        <KPBar kp={user?.totalXp ?? 0} level={user?.level ?? 1} />
      </header>

      <div className="px-5 pt-5 relative z-10 space-y-4">

        {/* Bento stat tiles */}
        <motion.div
          initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-3 gap-3"
        >
          <StatPill
            icon={<Flame size={16} />}
            value={user?.streak ?? 0}
            label={`Day${user?.streak === 1 ? "" : "s"} streak`}
            color="hsl(15 85% 60%)"
          />
          <StatPill
            icon={<Target size={16} />}
            value={`${accuracyPct}%`}
            label="Accuracy"
            color="hsl(191 85% 55%)"
          />
          <StatPill
            icon={<Sparkles size={16} />}
            value={progress?.totalAnswered ?? 0}
            label="Questions"
            color="hsl(270 80% 65%)"
          />
        </motion.div>

        {/* Featured Focus Session — large gradient card */}
        <motion.button
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          whileHover={{ scale: 1.005, y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => navigate("/study")}
          className="w-full rounded-2xl p-5 text-left btn-elevate relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${featuredSubject.from}, ${featuredSubject.to})`,
            boxShadow: `0 8px 32px ${featuredSubject.from}40`,
          }}
          data-testid="button-focus-session"
        >
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full opacity-20"
            style={{ background: "radial-gradient(circle, white, transparent 70%)" }} />
          <div className="relative z-10 flex items-center gap-4">
            <div className="text-4xl">{featuredSubject.icon}</div>
            <div className="flex-1">
              <p className="text-[10px] font-bold tracking-widest mb-0.5" style={{ color: "rgba(255,255,255,0.7)" }}>
                THIS WEEK · {featuredSubject.label.toUpperCase()}
              </p>
              <p className="text-lg font-bold mb-0.5" style={{ color: "white" }}>{featuredTopic}</p>
              <p className="text-xs" style={{ color: "rgba(255,255,255,0.85)" }}>
                Begin Focus Session — 5 puzzles
              </p>
            </div>
            <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.2)" }}>
              <ArrowRight size={18} color="white" />
            </div>
          </div>
        </motion.button>

        {/* Quick links */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}
          className="grid grid-cols-2 gap-3">
          <button
            onClick={() => navigate("/library")}
            className="rounded-2xl p-4 text-left flex items-center gap-3 transition-all"
            style={{
              background: "linear-gradient(135deg, rgba(245,158,11,0.12), rgba(245,138,101,0.06))",
              border: "1px solid rgba(245,158,11,0.25)",
            }}
            data-testid="link-library"
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center"
              style={{ background: "rgba(245,158,11,0.2)" }}>
              <BookOpen size={16} color="hsl(38 90% 60%)" />
            </div>
            <div>
              <p className="text-xs font-semibold" style={{ color: "hsl(220 14% 85%)" }}>Topic Library</p>
              <p className="text-[10px]" style={{ color: "hsl(240 5% 55%)" }}>Browse all subjects</p>
            </div>
          </button>
          <button
            onClick={() => navigate("/leaderboard")}
            className="rounded-2xl p-4 text-left flex items-center gap-3 transition-all"
            style={{
              background: "linear-gradient(135deg, rgba(236,72,153,0.12), rgba(168,85,247,0.06))",
              border: "1px solid rgba(236,72,153,0.25)",
            }}
            data-testid="link-leaderboard"
          >
            <div className="w-9 h-9 rounded-lg flex items-center justify-center"
              style={{ background: "rgba(236,72,153,0.2)" }}>
              🏆
            </div>
            <div>
              <p className="text-xs font-semibold" style={{ color: "hsl(220 14% 85%)" }}>Leaderboard</p>
              <p className="text-[10px]" style={{ color: "hsl(240 5% 55%)" }}>Sprint rankings</p>
            </div>
          </button>
        </motion.div>

        {/* Module list */}
        {topics && topics.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="pt-2">
            <h2 className="text-[10px] font-bold tracking-widest mb-3" style={{ color: "hsl(240 5% 50%)" }}>
              YOUR MODULES
            </h2>
            <div className="space-y-2.5">
              {topics.map((t, i) => (
                <motion.div
                  key={t.topic}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.05 }}
                >
                  <ModuleTile
                    topic={t.topic}
                    accuracy={t.accuracy}
                    level={t.level}
                    totalAnswered={t.totalAnswered}
                    onStudy={() => navigate(`/study?topic=${encodeURIComponent(t.topic)}`)}
                    onComplete={() => handleCompleteTopic(t.topic)}
                  />
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Weak spots */}
        {weakSpots && weakSpots.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="pt-2">
            <h2 className="text-[10px] font-bold tracking-widest mb-3" style={{ color: "hsl(38 90% 60%)" }}>
              NEEDS WORK
            </h2>
            <div className="flex flex-wrap gap-2">
              {weakSpots.map(w => {
                const c = SUBJECT_COLORS[detectSubject(w.topic)];
                return (
                  <button
                    key={w.topic}
                    onClick={() => navigate(`/study?topic=${encodeURIComponent(w.topic)}`)}
                    className="text-xs px-3 py-1.5 rounded-full transition-all"
                    style={{
                      background: `${c.from}15`,
                      border: `1px solid ${c.from}40`,
                      color: c.from,
                    }}
                  >
                    {w.topic} · {Math.round(w.accuracy * 100)}%
                  </button>
                );
              })}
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
