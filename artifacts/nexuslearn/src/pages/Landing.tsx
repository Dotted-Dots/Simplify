import { motion } from "framer-motion";
import { useLocation } from "wouter";

const FEATURES = [
  {
    title: "Socratic Puzzles",
    desc: "Pip never gives you the answer. He asks the right questions until you crack it yourself.",
    icon: "🧩",
  },
  {
    title: "Visual Diagrams",
    desc: "Interactive diagrams for Biology, Physics, and Chemistry. Drag, explore, and understand.",
    icon: "🔬",
  },
  {
    title: "Mastery Sprints",
    desc: "10-question timed sprints across your studied topics. Real global rankings.",
    icon: "⚡",
  },
  {
    title: "Pip — Your Companion",
    desc: "An AI buddy who tracks your weak spots and drops witty hints when you're stuck.",
    icon: "🪨",
  },
];

export default function Landing() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen text-foreground overflow-hidden" style={{ background: "#1A1A1B" }}>
      {/* Subtle ambient radial */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 80% 50% at 50% -10%, rgba(95,218,160,0.06) 0%, transparent 70%)",
        }}
      />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-5">
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="logo-script text-3xl"
          style={{ color: "hsl(158 60% 62%)" }}
        >
          Simplify
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="flex gap-3"
        >
          <button
            onClick={() => navigate("/login")}
            className="px-4 py-2 text-sm rounded-lg transition-all"
            style={{ color: "hsl(240 5% 60%)", border: "1px solid rgba(255,255,255,0.08)" }}
            data-testid="button-login"
          >
            Sign in
          </button>
          <button
            onClick={() => navigate("/register")}
            className="px-5 py-2 text-sm rounded-lg font-semibold btn-elevate transition-all"
            style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }}
            data-testid="button-get-started"
          >
            Get started
          </button>
        </motion.div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center text-center px-8 pt-20 pb-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="max-w-3xl"
        >
          <div
            className="inline-block text-xs font-medium tracking-widest px-4 py-1.5 rounded-full mb-8"
            style={{
              background: "rgba(95,218,160,0.08)",
              border: "1px solid rgba(95,218,160,0.2)",
              color: "hsl(158 60% 62%)",
              letterSpacing: "0.12em",
            }}
          >
            THE ANTI-SPARX — BUILT FOR YEAR 10
          </div>

          <h1
            className="text-5xl sm:text-6xl font-bold tracking-tight mb-6 leading-[1.1]"
            style={{ color: "hsl(220 14% 90%)" }}
          >
            STEM learning that
            <br />
            <span
              className="logo-script"
              style={{
                fontSize: "1.15em",
                background: "linear-gradient(135deg, hsl(158 60% 62%), hsl(191 85% 60%))",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              actually makes sense
            </span>
          </h1>

          <p className="text-base sm:text-lg leading-relaxed mb-10" style={{ color: "hsl(240 5% 55%)", maxWidth: "500px", margin: "0 auto 2.5rem" }}>
            Visual logic puzzles. A Socratic AI companion called Pip.
            Mastery sprints with real rankings. This is what revision should feel like.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate("/register")}
              className="px-8 py-3.5 rounded-xl font-semibold text-base btn-elevate transition-all"
              style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }}
              data-testid="button-hero-cta"
            >
              Begin your journey
            </button>
            <button
              onClick={() => navigate("/login")}
              className="px-8 py-3.5 rounded-xl font-medium text-base transition-all"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "hsl(220 14% 70%)",
              }}
              data-testid="button-hero-login"
            >
              Already have an account
            </button>
          </div>
        </motion.div>
      </section>

      {/* Feature cards */}
      <section className="relative z-10 px-8 pb-24">
        <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.08, duration: 0.4 }}
              className="glass rounded-2xl p-6"
              style={{ boxShadow: "0 4px 24px rgba(0,0,0,0.25)" }}
            >
              <div className="text-2xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-base mb-2" style={{ color: "hsl(220 14% 88%)" }}>{f.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "hsl(240 5% 52%)" }}>{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="relative z-10 text-center px-8 pb-20">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="max-w-xl mx-auto glass rounded-3xl p-10"
          style={{ boxShadow: "0 8px 40px rgba(0,0,0,0.3)" }}
        >
          <p className="logo-script text-4xl mb-4" style={{ color: "hsl(158 60% 62%)" }}>Ready?</p>
          <p className="text-sm mb-8" style={{ color: "hsl(240 5% 52%)" }}>
            Tell Simplify what you're studying this week. Pip handles the rest.
          </p>
          <button
            onClick={() => navigate("/register")}
            className="px-8 py-3 rounded-xl font-semibold btn-elevate transition-all"
            style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }}
            data-testid="button-bottom-cta"
          >
            Start for free
          </button>
        </motion.div>
      </section>
    </div>
  );
}
