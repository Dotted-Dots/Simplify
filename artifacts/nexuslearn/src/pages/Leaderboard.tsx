import { useEffect } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useGetLeaderboard, getGetLeaderboardQueryKey } from "@workspace/api-client-react";
import { isLoggedIn } from "@/lib/auth";
import { Trophy, Home, Clock } from "lucide-react";

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

export default function Leaderboard() {
  const [, navigate] = useLocation();

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const { data: entries, isLoading } = useGetLeaderboard({
    query: { queryKey: getGetLeaderboardQueryKey() },
  });

  const rankColor = (rank: number) =>
    rank === 1 ? "hsl(50 100% 55%)" :
    rank === 2 ? "hsl(0 0% 75%)" :
    rank === 3 ? "hsl(30 70% 50%)" :
    "hsl(240 5% 65%)";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(ellipse at 50% 0%, hsl(270 100% 60% / 0.08) 0%, transparent 50%)`,
        }}
      />

      <nav className="sticky top-0 z-20 border-b border-border backdrop-blur-sm px-6 py-4 flex items-center gap-4" style={{ background: "hsl(240 10% 4% / 0.9)" }}>
        <button onClick={() => navigate("/dashboard")} className="text-muted-foreground hover:text-foreground transition-colors">
          <Home size={18} />
        </button>
        <span className="text-lg font-black tracking-wider" style={{ color: "hsl(270 100% 60%)" }}>LEADERBOARD</span>
      </nav>

      <div className="max-w-2xl mx-auto px-4 py-8 relative z-10">
        <div className="text-center mb-8">
          <motion.div
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            <Trophy size={48} className="mx-auto mb-3" style={{ color: "hsl(270 100% 60%)" }} />
          </motion.div>
          <h1 className="text-2xl font-black mb-1">Global Rankings</h1>
          <p className="text-muted-foreground text-sm">Boss Challenge — all-time best</p>
        </div>

        {isLoading && (
          <div className="text-center py-20">
            <motion.div
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-sm text-muted-foreground tracking-widest"
            >
              LOADING...
            </motion.div>
          </div>
        )}

        {!isLoading && (!entries || entries.length === 0) && (
          <div className="text-center py-20 text-muted-foreground">
            <Trophy size={40} className="mx-auto mb-4 opacity-20" />
            <p className="font-semibold mb-1">No entries yet</p>
            <p className="text-sm">Be the first to complete a Boss Challenge!</p>
            <button
              onClick={() => navigate("/boss")}
              className="mt-6 px-6 py-3 rounded-lg font-bold text-sm"
              style={{ background: "hsl(270 100% 60%)", color: "white" }}
              data-testid="button-start-boss"
            >
              Take the Challenge
            </button>
          </div>
        )}

        {entries && entries.length > 0 && (
          <div className="space-y-3">
            {entries.map((entry, i) => (
              <motion.div
                key={`${entry.userId}-${entry.completedAt}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="rounded-xl border border-border p-4 flex items-center gap-4"
                style={{
                  background: entry.rank <= 3 ? `hsl(270 100% 60% / 0.04)` : "hsl(240 10% 6%)",
                  borderColor: entry.rank === 1 ? "hsl(50 100% 55% / 0.4)" : entry.rank <= 3 ? "hsl(270 100% 60% / 0.2)" : "hsl(240 10% 15%)",
                }}
                data-testid={`row-leaderboard-${i}`}
              >
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shrink-0"
                  style={{
                    background: entry.rank <= 3 ? `${rankColor(entry.rank)}22` : "hsl(240 10% 10%)",
                    color: rankColor(entry.rank),
                    border: `1px solid ${rankColor(entry.rank)}44`,
                  }}
                >
                  #{entry.rank}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate">{entry.username}</p>
                  <p className="text-xs text-muted-foreground">
                    {entry.score} / 10 correct
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-black text-lg" style={{ color: entry.rank === 1 ? "hsl(50 100% 55%)" : "hsl(0 0% 98%)" }}>
                    {Math.round(entry.percentage)}%
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1 justify-end">
                    <Clock size={11} />{formatTime(entry.timeMs)}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
