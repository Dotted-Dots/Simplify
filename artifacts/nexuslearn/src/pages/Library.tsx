import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { useGetCurrentUser, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import { isLoggedIn } from "@/lib/auth";
import BottomNav from "@/components/BottomNav";
import { Search, ArrowRight, Sparkles } from "lucide-react";

const TOPIC_LIBRARY = {
  Biology: ["Cell Division", "Genetics & Inheritance", "Menstruation Cycle", "Photosynthesis", "Respiration", "Natural Selection", "Homeostasis", "Nervous System"],
  Chemistry: ["Ionic Bonding", "Covalent Bonding", "Periodic Table", "Rates of Reaction", "Electrolysis", "Acids & Bases", "Organic Chemistry", "Metals & Reactivity"],
  Physics: ["Forces & Newton's Laws", "Electricity & Circuits", "Waves & EM Spectrum", "Atomic Structure", "Space Physics", "Magnetism", "Energy Transfers", "Particle Model"],
  Maths: ["Quadratics", "Simultaneous Equations", "Trigonometry", "Probability", "Vectors", "Surds", "Sequences", "Circle Theorems"],
};

type Subject = keyof typeof TOPIC_LIBRARY;

const SUBJECT_META: Record<Subject, {
  hue: string;
  light: string;
  emoji: string;
  blurb: string;
  gradient: string;
}> = {
  Biology: {
    hue: "hsl(158 65% 55%)",
    light: "hsl(158 70% 70%)",
    emoji: "🧬",
    blurb: "Life, cells & systems",
    gradient: "linear-gradient(135deg, rgba(91,212,156,0.22), rgba(20,178,140,0.06))",
  },
  Chemistry: {
    hue: "hsl(270 75% 65%)",
    light: "hsl(270 80% 78%)",
    emoji: "⚗️",
    blurb: "Atoms, bonds & reactions",
    gradient: "linear-gradient(135deg, rgba(168,85,247,0.22), rgba(124,58,237,0.06))",
  },
  Physics: {
    hue: "hsl(191 85% 55%)",
    light: "hsl(191 90% 70%)",
    emoji: "⚡",
    blurb: "Forces, waves & energy",
    gradient: "linear-gradient(135deg, rgba(20,178,220,0.22), rgba(8,145,178,0.06))",
  },
  Maths: {
    hue: "hsl(38 92% 60%)",
    light: "hsl(38 95% 72%)",
    emoji: "📐",
    blurb: "Algebra, geometry & more",
    gradient: "linear-gradient(135deg, rgba(245,158,66,0.22), rgba(217,119,6,0.06))",
  },
};

export default function Library() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [activeSubject, setActiveSubject] = useState<Subject | null>(null);

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const { data: user } = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey() } });

  const allTopics = Object.entries(TOPIC_LIBRARY).flatMap(([subject, topics]) =>
    topics.map(t => ({ topic: t, subject: subject as Subject }))
  );

  const searching = search.trim().length > 0;
  const filtered = searching
    ? allTopics.filter(({ topic }) => topic.toLowerCase().includes(search.toLowerCase()))
    : (activeSubject ? allTopics.filter(t => t.subject === activeSubject) : []);

  const subjects = Object.keys(TOPIC_LIBRARY) as Subject[];

  return (
    <div className="min-h-screen pb-24 relative overflow-hidden" style={{ background: "#0d0a18" }}>
      {/* Ambient gradient blobs */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(168,85,247,0.18) 0%, transparent 70%)", filter: "blur(40px)" }} />
        <div className="absolute top-40 right-0 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(20,178,220,0.15) 0%, transparent 70%)", filter: "blur(40px)" }} />
        <div className="absolute bottom-40 left-1/3 w-72 h-72 rounded-full" style={{ background: "radial-gradient(circle, rgba(91,212,156,0.12) 0%, transparent 70%)", filter: "blur(40px)" }} />
      </div>

      <header className="relative z-20 px-5 pt-8 pb-4">
        <div className="flex items-baseline justify-between mb-1">
          <h1 className="text-2xl font-bold" style={{ color: "hsl(220 14% 92%)", letterSpacing: "-0.02em" }}>Library</h1>
          <span className="text-xs" style={{ color: "hsl(240 5% 50%)" }}>{allTopics.length} topics</span>
        </div>
        <p className="text-sm mb-5" style={{ color: "hsl(240 5% 60%)" }}>Pick a subject. Pick a topic. Get to it.</p>

        <div className="relative">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: "hsl(240 5% 55%)" }} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search any topic..."
            className="w-full pl-11 pr-4 py-3 rounded-2xl text-sm outline-none"
            style={{
              background: "rgba(255,255,255,0.05)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "hsl(220 14% 88%)",
            }}
            data-testid="input-search"
          />
        </div>
      </header>

      <div className="px-5 relative z-10">
        {/* Search results take over */}
        {searching && (
          <div>
            <p className="text-xs mb-3" style={{ color: "hsl(240 5% 50%)" }}>
              {filtered.length} result{filtered.length === 1 ? "" : "s"} for "{search}"
            </p>
            <div className="space-y-2">
              {filtered.map(({ topic, subject }, i) => {
                const meta = SUBJECT_META[subject];
                return (
                  <motion.button
                    key={topic}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.02 }}
                    onClick={() => navigate(`/study?topic=${encodeURIComponent(topic)}`)}
                    className="w-full text-left rounded-2xl p-4 flex items-center gap-3 transition-all"
                    style={{
                      background: "rgba(255,255,255,0.04)",
                      backdropFilter: "blur(20px)",
                      WebkitBackdropFilter: "blur(20px)",
                      border: "1px solid rgba(255,255,255,0.06)",
                    }}
                    data-testid={`topic-card-${topic}`}
                  >
                    <span className="text-xl">{meta.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold" style={{ color: "hsl(220 14% 90%)" }}>{topic}</p>
                      <p className="text-[10px] uppercase tracking-wider mt-0.5" style={{ color: meta.hue, fontWeight: 600 }}>{subject}</p>
                    </div>
                    <ArrowRight size={14} style={{ color: meta.hue }} />
                  </motion.button>
                );
              })}
              {filtered.length === 0 && (
                <div className="text-center py-12">
                  <p className="text-sm" style={{ color: "hsl(240 5% 45%)" }}>Nothing matches "{search}".</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Subject hero cards (default view) */}
        {!searching && !activeSubject && (
          <div>
            <div className="grid grid-cols-2 gap-3 mb-6">
              {subjects.map((subject, i) => {
                const meta = SUBJECT_META[subject];
                const topicsCount = TOPIC_LIBRARY[subject].length;
                const isCurrentSubject = TOPIC_LIBRARY[subject].includes(user?.weeklyTopic ?? "");
                return (
                  <motion.button
                    key={subject}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    whileHover={{ y: -2, scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setActiveSubject(subject)}
                    className="text-left rounded-2xl p-4 relative overflow-hidden"
                    style={{
                      background: meta.gradient,
                      backdropFilter: "blur(20px)",
                      WebkitBackdropFilter: "blur(20px)",
                      border: `1px solid ${meta.hue}33`,
                      boxShadow: `0 8px 32px ${meta.hue}1a`,
                      minHeight: "150px",
                    }}
                    data-testid={`subject-${subject}`}
                  >
                    {/* Glow accent */}
                    <div className="absolute top-0 right-0 w-16 h-16 rounded-full" style={{ background: `radial-gradient(circle, ${meta.hue}40 0%, transparent 70%)`, filter: "blur(20px)" }} />

                    <div className="relative">
                      <div className="text-3xl mb-2">{meta.emoji}</div>
                      <p className="text-base font-bold mb-0.5" style={{ color: meta.light }}>{subject}</p>
                      <p className="text-[11px] mb-3" style={{ color: "hsl(220 14% 70%)" }}>{meta.blurb}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px]" style={{ color: "hsl(240 5% 55%)" }}>{topicsCount} topics</span>
                        {isCurrentSubject && (
                          <span className="text-[9px] font-bold tracking-wider px-2 py-0.5 rounded-full" style={{ background: `${meta.hue}20`, color: meta.light, border: `1px solid ${meta.hue}40` }}>
                            ACTIVE
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Suggestion strip */}
            {user?.weeklyTopic && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="rounded-2xl p-4 flex items-center gap-3"
                style={{
                  background: "linear-gradient(135deg, rgba(168,85,247,0.18), rgba(20,178,220,0.08))",
                  border: "1px solid rgba(168,85,247,0.25)",
                  backdropFilter: "blur(20px)",
                  WebkitBackdropFilter: "blur(20px)",
                }}
              >
                <Sparkles size={18} style={{ color: "hsl(270 80% 75%)" }} />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: "hsl(270 80% 70%)" }}>This week</p>
                  <p className="text-sm font-semibold truncate" style={{ color: "hsl(220 14% 90%)" }}>{user.weeklyTopic}</p>
                </div>
                <button
                  onClick={() => navigate(`/study?topic=${encodeURIComponent(user.weeklyTopic)}`)}
                  className="text-xs font-semibold px-3 py-1.5 rounded-full"
                  style={{ background: "linear-gradient(90deg, hsl(270 80% 60%), hsl(320 80% 60%))", color: "white" }}
                  data-testid="button-continue-weekly"
                >
                  Study
                </button>
              </motion.div>
            )}
          </div>
        )}

        {/* Subject detail view */}
        <AnimatePresence mode="wait">
          {!searching && activeSubject && (
            <motion.div
              key={activeSubject}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
            >
              {(() => {
                const meta = SUBJECT_META[activeSubject];
                const topics = TOPIC_LIBRARY[activeSubject];
                return (
                  <>
                    <button
                      onClick={() => setActiveSubject(null)}
                      className="text-xs mb-4 flex items-center gap-1"
                      style={{ color: "hsl(240 5% 55%)" }}
                      data-testid="button-back-subjects"
                    >
                      ← All subjects
                    </button>

                    <div className="rounded-2xl p-5 mb-5 relative overflow-hidden" style={{
                      background: meta.gradient,
                      border: `1px solid ${meta.hue}33`,
                      boxShadow: `0 8px 32px ${meta.hue}1a`,
                    }}>
                      <div className="absolute top-0 right-0 w-32 h-32 rounded-full" style={{ background: `radial-gradient(circle, ${meta.hue}40 0%, transparent 70%)`, filter: "blur(30px)" }} />
                      <div className="relative flex items-center gap-3">
                        <div className="text-4xl">{meta.emoji}</div>
                        <div className="flex-1">
                          <p className="text-xl font-bold" style={{ color: meta.light, letterSpacing: "-0.01em" }}>{activeSubject}</p>
                          <p className="text-xs" style={{ color: "hsl(220 14% 70%)" }}>{meta.blurb} · {topics.length} topics</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {topics.map((topic, i) => {
                        const isCurrent = topic === user?.weeklyTopic;
                        return (
                          <motion.button
                            key={topic}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.03 }}
                            whileHover={{ x: 3 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => navigate(`/study?topic=${encodeURIComponent(topic)}`)}
                            className="text-left rounded-xl p-3.5 flex items-center gap-3"
                            style={{
                              background: isCurrent ? `${meta.hue}1a` : "rgba(255,255,255,0.04)",
                              border: isCurrent ? `1px solid ${meta.hue}40` : "1px solid rgba(255,255,255,0.07)",
                              backdropFilter: "blur(12px)",
                              WebkitBackdropFilter: "blur(12px)",
                            }}
                            data-testid={`topic-card-${topic}`}
                          >
                            <div className="w-1.5 h-8 rounded-full" style={{ background: meta.hue, opacity: isCurrent ? 1 : 0.4 }} />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-semibold" style={{ color: "hsl(220 14% 90%)" }}>{topic}</p>
                              {isCurrent && <p className="text-[10px] mt-0.5" style={{ color: meta.light }}>This week's focus</p>}
                            </div>
                            <ArrowRight size={14} style={{ color: meta.hue, opacity: 0.7 }} />
                          </motion.button>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <BottomNav />
    </div>
  );
}
