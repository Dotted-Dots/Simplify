import { useEffect } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useGetLeaderboard, getGetLeaderboardQueryKey, useGetCurrentUser, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import { isLoggedIn } from "@/lib/auth";
import BottomNav from "@/components/BottomNav";
import { Clock, Check, Trophy, Zap } from "lucide-react";

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${m}:${(s % 60).toString().padStart(2, "0")}`;
}

const RANK_META = [
  { color: "hsl(45 100% 60%)", glow: "rgba(250,200,40,0.35)", label: "🥇" },
  { color: "hsl(0 0% 78%)", glow: "rgba(220,220,230,0.3)", label: "🥈" },
  { color: "hsl(28 70% 55%)", glow: "rgba(220,140,80,0.3)", label: "🥉" },
];

export default function Leaderboard() {
  const [, navigate] = useLocation();

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const { data: entries, isLoading } = useGetLeaderboard({ query: { queryKey: getGetLeaderboardQueryKey() } });
  const { data: currentUser } = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey() } });

  return (
    <div className="min-h-screen pb-24 relative overflow-hidden" style={{ background: "#0d0a18" }}>
      {/* Ambient blobs */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(245,158,66,0.18) 0%, transparent 70%)", filter: "blur(50px)" }} />
        <div className="absolute top-40 left-0 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(168,85,247,0.15) 0%, transparent 70%)", filter: "blur(50px)" }} />
      </div>

      <header className="relative z-20 px-5 pt-8 pb-5">
        <div className="flex items-center gap-2 mb-1">
          <Trophy size={20} style={{ color: "hsl(45 100% 60%)" }} />
          <h1 className="text-2xl font-bold" style={{ color: "hsl(220 14% 92%)", letterSpacing: "-0.02em" }}>Leaderboard</h1>
        </div>
        <p className="text-sm" style={{ color: "hsl(240 5% 60%)" }}>Top sprinters · ranked by accuracy then speed</p>
      </header>

      <div className="px-5 relative z-10">
        {isLoading && (
          <div className="text-center py-20">
            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity }}
              className="text-xs tracking-[0.3em]" style={{ color: "hsl(240 5% 45%)" }}>LOADING</motion.div>
          </div>
        )}

        {!isLoading && (!entries || entries.length === 0) && (
          <div className="text-center py-16 rounded-2xl" style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.06)",
          }}>
            <Trophy size={40} className="mx-auto mb-3 opacity-30" style={{ color: "hsl(45 100% 60%)" }} />
            <p className="text-sm font-semibold mb-1" style={{ color: "hsl(220 14% 75%)" }}>No sprints yet</p>
            <p className="text-xs mb-6" style={{ color: "hsl(240 5% 50%)" }}>Be the first to set a record.</p>
            <motion.button
              onClick={() => navigate("/boss")}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="px-6 py-2.5 rounded-xl text-sm font-bold"
              style={{
                background: "linear-gradient(135deg, hsl(38 95% 60%), hsl(320 80% 60%))",
                color: "white",
                boxShadow: "0 8px 24px rgba(245,158,66,0.35)",
              }}
              data-testid="button-start-sprint"
            >
              Start a Sprint →
            </motion.button>
          </div>
        )}

        {entries && entries.length > 0 && (
          <>
            {/* Top 3 podium */}
            {entries.length >= 1 && (
              <div className="grid grid-cols-3 gap-2.5 mb-5 items-end">
                {/* Silver (rank 2) */}
                {entries[1] ? <PodiumCard entry={entries[1]} meta={RANK_META[1]} height="h-32" myUsername={currentUser?.username} /> : <div />}
                {/* Gold (rank 1) */}
                <PodiumCard entry={entries[0]} meta={RANK_META[0]} height="h-40" featured myUsername={currentUser?.username} />
                {/* Bronze (rank 3) */}
                {entries[2] ? <PodiumCard entry={entries[2]} meta={RANK_META[2]} height="h-28" myUsername={currentUser?.username} /> : <div />}
              </div>
            )}

            {/* Rest of the list */}
            {entries.length > 3 && (
              <div className="space-y-2 mt-6">
                <p className="text-[10px] uppercase tracking-widest font-semibold mb-2 px-1" style={{ color: "hsl(240 5% 50%)" }}>
                  All sprinters
                </p>
                {entries.slice(3).map((entry, i) => {
                  const isMe = currentUser?.username === entry.username;
                  return (
                    <motion.div
                      key={`${entry.userId}-${entry.completedAt}`}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="rounded-xl flex items-center gap-3 px-4 py-3"
                      style={{
                        background: isMe ? "rgba(168,85,247,0.1)" : "rgba(255,255,255,0.04)",
                        backdropFilter: "blur(12px)",
                        WebkitBackdropFilter: "blur(12px)",
                        border: isMe ? "1px solid rgba(168,85,247,0.35)" : "1px solid rgba(255,255,255,0.06)",
                      }}
                      data-testid={`row-${i}`}
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                        style={{ background: "rgba(255,255,255,0.05)", color: "hsl(240 5% 65%)" }}
                      >
                        {entry.rank}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate" style={{ color: isMe ? "hsl(270 80% 78%)" : "hsl(220 14% 85%)" }}>
                          {entry.username} {isMe && <span className="text-[9px] font-bold tracking-wider" style={{ color: "hsl(270 80% 70%)" }}>(YOU)</span>}
                        </p>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-[11px] flex items-center gap-1" style={{ color: "hsl(158 55% 60%)" }}>
                            <Check size={10} />{entry.score}/10
                          </span>
                          <span className="text-[11px] flex items-center gap-1" style={{ color: "hsl(38 80% 60%)" }}>
                            <Clock size={10} />{formatTime(entry.timeMs)}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold" style={{ color: "hsl(220 14% 75%)" }}>{(entry as any).sprintScore ?? Math.round(entry.percentage * 10)}</p>
                        <p className="text-[9px] uppercase tracking-wider" style={{ color: "hsl(240 5% 45%)" }}>pts</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Legend */}
            <div className="mt-6 rounded-xl p-3 flex items-center justify-around text-[10px]" style={{
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.05)",
              color: "hsl(240 5% 55%)",
            }}>
              <span className="flex items-center gap-1"><Check size={11} style={{ color: "hsl(158 55% 60%)" }} />Correct answers</span>
              <span className="flex items-center gap-1"><Clock size={11} style={{ color: "hsl(38 80% 60%)" }} />Sprint time</span>
              <span className="flex items-center gap-1"><Zap size={11} style={{ color: "hsl(270 80% 70%)" }} />Sprint score</span>
            </div>
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
}

function PodiumCard({
  entry,
  meta,
  height,
  featured,
  myUsername,
}: {
  entry: any;
  meta: { color: string; glow: string; label: string };
  height: string;
  featured?: boolean;
  myUsername?: string;
}) {
  const isMe = myUsername === entry.username;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: featured ? 0 : 0.15 }}
      className={`${height} rounded-2xl p-3 flex flex-col items-center justify-end relative overflow-hidden`}
      style={{
        background: `linear-gradient(180deg, ${meta.color}1a, ${meta.color}05)`,
        border: `1px solid ${meta.color}40`,
        boxShadow: `0 8px 28px ${meta.glow}, inset 0 1px 0 rgba(255,255,255,0.08)`,
      }}
      data-testid={`podium-${entry.rank}`}
    >
      {/* Medal */}
      <div className="text-2xl mb-1" style={{ filter: featured ? `drop-shadow(0 0 12px ${meta.glow})` : "none" }}>
        {meta.label}
      </div>
      <p className="text-[10px] font-bold tracking-widest" style={{ color: meta.color }}>#{entry.rank}</p>
      <p className={`${featured ? "text-sm" : "text-xs"} font-semibold text-center truncate w-full mt-1`}
        style={{ color: isMe ? "hsl(270 80% 80%)" : "hsl(220 14% 92%)" }}>
        {entry.username}
        {isMe && <span className="block text-[9px] font-bold" style={{ color: "hsl(270 80% 70%)" }}>(YOU)</span>}
      </p>
      <div className="flex items-center gap-2 mt-1">
        <span className="text-[10px] flex items-center gap-0.5" style={{ color: "hsl(158 55% 65%)" }}>
          <Check size={9} />{entry.score}/10
        </span>
        <span className="text-[10px] flex items-center gap-0.5" style={{ color: "hsl(240 5% 60%)" }}>
          <Clock size={9} />{formatTime(entry.timeMs)}
        </span>
      </div>
      <p className={`${featured ? "text-lg" : "text-base"} font-bold mt-0.5`} style={{ color: meta.color }}>
        {entry.sprintScore ?? Math.round(entry.percentage * 10)}
      </p>
    </motion.div>
  );
}
