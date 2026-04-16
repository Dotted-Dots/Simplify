import { useEffect } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useGetLeaderboard, getGetLeaderboardQueryKey } from "@workspace/api-client-react";
import { isLoggedIn } from "@/lib/auth";
import BottomNav from "@/components/BottomNav";
import { Clock } from "lucide-react";

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${m}:${(s % 60).toString().padStart(2, "0")}`;
}

export default function Leaderboard() {
  const [, navigate] = useLocation();

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const { data: entries, isLoading } = useGetLeaderboard({ query: { queryKey: getGetLeaderboardQueryKey() } });

  const rankColor = (rank: number) =>
    rank === 1 ? "hsl(50 100% 58%)" :
    rank === 2 ? "hsl(0 0% 72%)" :
    rank === 3 ? "hsl(30 70% 52%)" : "hsl(240 5% 50%)";

  return (
    <div className="min-h-screen pb-24" style={{ background: "#1A1A1B" }}>
      <div className="fixed inset-0 pointer-events-none" style={{
        background: "radial-gradient(ellipse 60% 40% at 50% 0%, rgba(95,218,160,0.04) 0%, transparent 60%)",
      }} />

      <header className="sticky top-0 z-20 px-5 pt-6 pb-5" style={{ background: "rgba(26,26,27,0.9)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" }}>
        <h1 className="text-lg font-semibold" style={{ color: "hsl(220 14% 88%)" }}>Leaderboard</h1>
        <p className="text-xs mt-0.5" style={{ color: "hsl(240 5% 45%)" }}>Mastery Sprint · All-time best</p>
      </header>

      <div className="px-5 pt-4 relative z-10">
        {isLoading && (
          <div className="text-center py-20">
            <motion.div animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.5, repeat: Infinity }}
              className="text-xs tracking-widest" style={{ color: "hsl(240 5% 40%)" }}>LOADING</motion.div>
          </div>
        )}

        {!isLoading && (!entries || entries.length === 0) && (
          <div className="text-center py-16">
            <p className="text-sm mb-1" style={{ color: "hsl(220 14% 55%)" }}>No sprints completed yet</p>
            <p className="text-xs mb-6" style={{ color: "hsl(240 5% 38%)" }}>Be the first to complete a Mastery Sprint.</p>
            <button onClick={() => navigate("/boss")} className="px-6 py-2.5 rounded-xl text-sm font-semibold btn-elevate" style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }} data-testid="button-start-sprint">
              Start a Sprint
            </button>
          </div>
        )}

        {entries && entries.length > 0 && (
          <div className="space-y-2.5">
            {entries.map((entry, i) => (
              <motion.div
                key={`${entry.userId}-${entry.completedAt}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="rounded-xl flex items-center gap-3.5 px-4 py-3.5"
                style={{
                  background: entry.rank <= 3 ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.03)",
                  border: `1px solid ${entry.rank <= 3 ? `${rankColor(entry.rank)}28` : "rgba(255,255,255,0.06)"}`,
                }}
                data-testid={`row-${i}`}
              >
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                  style={{ background: `${rankColor(entry.rank)}14`, color: rankColor(entry.rank) }}
                >
                  {entry.rank}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: "hsl(220 14% 82%)" }}>{entry.username}</p>
                  <p className="text-xs" style={{ color: "hsl(240 5% 42%)" }}>{entry.score}/10 correct</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-base font-bold" style={{ color: entry.rank === 1 ? "hsl(50 100% 58%)" : "hsl(220 14% 80%)" }}>
                    {Math.round(entry.percentage)}%
                  </p>
                  <p className="text-xs flex items-center gap-0.5 justify-end" style={{ color: "hsl(240 5% 40%)" }}>
                    <Clock size={10} />{formatTime(entry.timeMs)}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
