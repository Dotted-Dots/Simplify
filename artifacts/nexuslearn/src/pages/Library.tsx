import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useGetCurrentUser, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import { isLoggedIn } from "@/lib/auth";
import BottomNav from "@/components/BottomNav";
import { Search } from "lucide-react";

const TOPIC_LIBRARY = {
  Biology: ["Cell Division", "Genetics & Inheritance", "Menstruation Cycle", "Photosynthesis", "Respiration", "Natural Selection", "Homeostasis", "Nervous System"],
  Chemistry: ["Ionic Bonding", "Covalent Bonding", "Periodic Table", "Rates of Reaction", "Electrolysis", "Acids & Bases", "Organic Chemistry", "Metals & Reactivity"],
  Physics: ["Forces & Newton's Laws", "Electricity & Circuits", "Waves & EM Spectrum", "Atomic Structure", "Space Physics", "Magnetism", "Energy Transfers", "Particle Model"],
  Maths: ["Quadratics", "Simultaneous Equations", "Trigonometry", "Probability", "Vectors", "Surds", "Sequences", "Circle Theorems"],
};

type Subject = keyof typeof TOPIC_LIBRARY;

export default function Library() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [activeSubject, setActiveSubject] = useState<Subject | "All">("All");

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  const { data: user } = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey() } });

  const subjects = ["All", ...Object.keys(TOPIC_LIBRARY)] as (Subject | "All")[];

  const allTopics = Object.entries(TOPIC_LIBRARY).flatMap(([subject, topics]) =>
    topics.map(t => ({ topic: t, subject: subject as Subject }))
  );

  const filtered = allTopics.filter(({ topic, subject }) => {
    const matchSearch = topic.toLowerCase().includes(search.toLowerCase());
    const matchSubject = activeSubject === "All" || subject === activeSubject;
    return matchSearch && matchSubject;
  });

  const subjectColors: Record<string, string> = {
    Biology: "hsl(158 60% 55%)",
    Chemistry: "hsl(270 70% 65%)",
    Physics: "hsl(191 85% 55%)",
    Maths: "hsl(38 90% 58%)",
  };

  return (
    <div className="min-h-screen pb-24" style={{ background: "#1A1A1B" }}>
      <div className="fixed inset-0 pointer-events-none" style={{
        background: "radial-gradient(ellipse 60% 40% at 50% 0%, rgba(0,217,255,0.03) 0%, transparent 60%)",
      }} />

      <header className="sticky top-0 z-20 px-5 pt-6 pb-4" style={{ background: "rgba(26,26,27,0.9)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" }}>
        <h1 className="text-lg font-semibold mb-4" style={{ color: "hsl(220 14% 88%)" }}>Topic Library</h1>

        {/* Search */}
        <div className="relative mb-4">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "hsl(240 5% 45%)" }} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search topics..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.07)", color: "hsl(220 14% 85%)" }}
            data-testid="input-search"
          />
        </div>

        {/* Subject filter */}
        <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
          {subjects.map(s => (
            <button
              key={s}
              onClick={() => setActiveSubject(s)}
              className="shrink-0 text-xs px-3 py-1.5 rounded-full font-medium transition-all"
              style={activeSubject === s
                ? { background: s === "All" ? "hsl(191 85% 48%)" : subjectColors[s] ?? "hsl(191 85% 48%)", color: "hsl(240 3% 8%)" }
                : { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(240 5% 55%)" }}
              data-testid={`filter-${s}`}
            >
              {s}
            </button>
          ))}
        </div>
      </header>

      <div className="px-5 pt-4 relative z-10">
        <div className="grid grid-cols-2 gap-3">
          {filtered.map(({ topic, subject }, i) => {
            const color = subjectColors[subject] ?? "hsl(158 60% 55%)";
            const isCurrent = topic === user?.weeklyTopic;
            return (
              <motion.button
                key={`${subject}-${topic}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
                className="rounded-xl p-4 text-left transition-all"
                style={{
                  background: isCurrent ? `${color}12` : "rgba(255,255,255,0.04)",
                  border: isCurrent ? `1px solid ${color}40` : "1px solid rgba(255,255,255,0.07)",
                }}
                onClick={() => navigate(`/study?topic=${encodeURIComponent(topic)}`)}
                data-testid={`topic-card-${topic}`}
              >
                <span className="text-xs font-medium block mb-1" style={{ color: `${color}` }}>{subject}</span>
                <span className="text-sm font-semibold leading-tight block" style={{ color: "hsl(220 14% 85%)" }}>{topic}</span>
                {isCurrent && (
                  <span className="text-[10px] mt-1.5 block" style={{ color }}>Current topic</span>
                )}
              </motion.button>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <p className="text-sm" style={{ color: "hsl(240 5% 40%)" }}>No topics match "{search}"</p>
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
