import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { PipAvatar } from "@/components/Pip";

const FEATURES = [
  {
    title: "Socratic Puzzles",
    desc: "Pip never just hands you the answer. He nudges your thinking until it clicks.",
    color: "hsl(270 80% 65%)",
    bgFrom: "rgba(168,85,247,0.18)",
    bgTo: "rgba(168,85,247,0.04)",
    icon: "🧩",
  },
  {
    title: "Animated Diagrams",
    desc: "Atoms, waves, forces — drawn live as you study, never static screenshots.",
    color: "hsl(191 85% 55%)",
    bgFrom: "rgba(20,178,220,0.18)",
    bgTo: "rgba(20,178,220,0.04)",
    icon: "🔬",
  },
  {
    title: "Mastery Sprints",
    desc: "Timed sprints across your studied topics. Real global rankings, no bots.",
    color: "hsl(38 90% 60%)",
    bgFrom: "rgba(245,158,11,0.18)",
    bgTo: "rgba(245,158,11,0.04)",
    icon: "⚡",
  },
  {
    title: "Type or Pick",
    desc: "Multiple-choice for speed, type-in answers for real recall — your brain gets both.",
    color: "hsl(320 80% 65%)",
    bgFrom: "rgba(236,72,153,0.18)",
    bgTo: "rgba(236,72,153,0.04)",
    icon: "✍️",
  },
  {
    title: "Adapts To You",
    desc: "Tell us your year — questions auto-tune to GCSE Year 10, Year 11, or A-Level.",
    color: "hsl(158 60% 55%)",
    bgFrom: "rgba(91,212,156,0.18)",
    bgTo: "rgba(91,212,156,0.04)",
    icon: "🎯",
  },
  {
    title: "Pip — Your Buddy",
    desc: "An AI mate who watches your weak spots and drops hints right when you stall.",
    color: "hsl(15 85% 65%)",
    bgFrom: "rgba(245,138,101,0.18)",
    bgTo: "rgba(245,138,101,0.04)",
    icon: "🫧",
  },
];

export default function Landing() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen text-foreground overflow-hidden relative" style={{ background: "#1A1A1B" }}>
      {/* Ambient color blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(168,85,247,0.18) 0%, transparent 70%)", filter: "blur(40px)" }} />
        <div className="absolute -top-20 right-0 w-[450px] h-[450px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(20,178,220,0.15) 0%, transparent 70%)", filter: "blur(40px)" }} />
        <div className="absolute top-[40%] left-[20%] w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(236,72,153,0.10) 0%, transparent 70%)", filter: "blur(40px)" }} />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 sm:px-8 py-5">
        <motion.div
          initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="logo-script text-3xl"
          style={{ color: "white" }}
        >
          Simplify
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="flex gap-3"
        >
          <button
            onClick={() => navigate("/login")}
            className="px-4 py-2 text-sm rounded-lg transition-all"
            style={{ color: "hsl(240 5% 70%)", border: "1px solid rgba(255,255,255,0.1)" }}
            data-testid="button-login"
          >
            Sign in
          </button>
          <button
            onClick={() => navigate("/register")}
            className="px-5 py-2 text-sm rounded-lg font-semibold btn-elevate transition-all"
            style={{
              background: "linear-gradient(135deg, hsl(270 80% 60%), hsl(191 85% 50%))",
              color: "white",
              boxShadow: "0 4px 16px rgba(168,85,247,0.3)",
            }}
            data-testid="button-get-started"
          >
            Get started
          </button>
        </motion.div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center text-center px-6 sm:px-8 pt-12 sm:pt-16 pb-20">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1 }} className="max-w-3xl">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-8"
            style={{
              background: "linear-gradient(90deg, rgba(168,85,247,0.15), rgba(20,178,220,0.15))",
              border: "1px solid rgba(168,85,247,0.25)",
            }}
          >
            <span className="w-2 h-2 rounded-full" style={{ background: "hsl(158 60% 55%)", boxShadow: "0 0 8px hsl(158 60% 55%)" }} />
            <span className="text-xs font-medium" style={{ color: "hsl(220 14% 80%)", letterSpacing: "0.06em" }}>
              Built for GCSE & A-Level students
            </span>
          </motion.div>

          <h1 className="text-5xl sm:text-6xl font-bold tracking-tight mb-6 leading-[1.1]" style={{ color: "hsl(220 14% 92%)" }}>
            STEM revision that
            <br />
            <span
              className="logo-script"
              style={{
                fontSize: "1.15em",
                background: "linear-gradient(135deg, hsl(270 80% 70%) 0%, hsl(191 85% 60%) 50%, hsl(320 80% 70%) 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              actually makes sense
            </span>
          </h1>

          <p className="text-base sm:text-lg leading-relaxed mb-10" style={{ color: "hsl(240 5% 60%)", maxWidth: "520px", margin: "0 auto 2.5rem" }}>
            Visual logic puzzles. Animated diagrams. A Socratic AI buddy called Pip.
            Mastery sprints with real global rankings.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate("/register")}
              className="px-8 py-3.5 rounded-xl font-semibold text-base btn-elevate transition-all"
              style={{
                background: "linear-gradient(135deg, hsl(270 80% 58%), hsl(191 85% 50%))",
                color: "white",
                boxShadow: "0 8px 24px rgba(168,85,247,0.35)",
              }}
              data-testid="button-hero-cta"
            >
              Begin your journey
            </button>
            <button
              onClick={() => navigate("/login")}
              className="px-8 py-3.5 rounded-xl font-medium text-base transition-all"
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "hsl(220 14% 78%)",
              }}
              data-testid="button-hero-login"
            >
              Already have an account
            </button>
          </div>

          {/* Pip preview */}
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mt-14 inline-flex items-center gap-3 px-5 py-3 rounded-2xl"
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              backdropFilter: "blur(12px)",
            }}
          >
            <PipAvatar size={36} />
            <span className="text-sm" style={{ color: "hsl(240 5% 70%)" }}>
              <span style={{ color: "hsl(270 80% 70%)", fontWeight: 600 }}>Pip:</span> Hey, I'll be your study buddy.
            </span>
          </motion.div>
        </motion.div>
      </section>

      {/* Feature cards */}
      <section className="relative z-10 px-6 sm:px-8 pb-24">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.06, duration: 0.4 }}
              whileHover={{ y: -4, scale: 1.01 }}
              className="rounded-2xl p-6 cursor-default relative overflow-hidden group"
              style={{
                background: `linear-gradient(135deg, ${f.bgFrom} 0%, ${f.bgTo} 100%)`,
                border: `1px solid ${f.color}30`,
                boxShadow: `0 4px 24px ${f.color}10`,
              }}
            >
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: `radial-gradient(circle at top right, ${f.color}20 0%, transparent 60%)` }} />
              <div className="relative z-10">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-3 text-2xl"
                  style={{ background: `${f.color}20`, border: `1px solid ${f.color}40` }}>
                  {f.icon}
                </div>
                <h3 className="font-semibold text-base mb-2" style={{ color: "hsl(220 14% 92%)" }}>{f.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "hsl(240 5% 60%)" }}>{f.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="relative z-10 text-center px-6 sm:px-8 pb-20">
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}
          className="max-w-xl mx-auto rounded-3xl p-10 relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, rgba(168,85,247,0.1) 0%, rgba(20,178,220,0.08) 50%, rgba(236,72,153,0.1) 100%)",
            border: "1px solid rgba(168,85,247,0.2)",
            boxShadow: "0 8px 40px rgba(0,0,0,0.3)",
          }}
        >
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: "radial-gradient(circle at top, rgba(168,85,247,0.15), transparent 70%)" }} />
          <div className="relative z-10">
            <p className="logo-script text-4xl mb-4" style={{
              background: "linear-gradient(135deg, hsl(270 80% 70%), hsl(191 85% 60%))",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>Ready?</p>
            <p className="text-sm mb-8" style={{ color: "hsl(240 5% 60%)" }}>
              Tell Simplify what you're studying this week. Pip handles the rest.
            </p>
            <button
              onClick={() => navigate("/register")}
              className="px-8 py-3 rounded-xl font-semibold btn-elevate transition-all"
              style={{
                background: "linear-gradient(135deg, hsl(270 80% 58%), hsl(191 85% 50%))",
                color: "white",
                boxShadow: "0 6px 20px rgba(168,85,247,0.35)",
              }}
              data-testid="button-bottom-cta"
            >
              Start for free
            </button>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
