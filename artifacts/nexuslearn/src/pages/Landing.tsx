import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { Zap, Brain, Trophy, Shield } from "lucide-react";

export default function Landing() {
  const [, navigate] = useLocation();

  const features = [
    {
      icon: Brain,
      title: "Visual Logic Puzzles",
      description: "Not boring calc problems. Think like a detective, reason like a scientist.",
    },
    {
      icon: Zap,
      title: "AI-Powered Personalization",
      description: "Gemini generates custom puzzles for YOUR topic, this week, at YOUR level.",
    },
    {
      icon: Trophy,
      title: "Boss Challenges",
      description: "Monthly 10-question sprints with global leaderboards. Compete for the top.",
    },
    {
      icon: Shield,
      title: "Mastery Tracking",
      description: "The AI remembers your weak spots and levels them up until you're unstoppable.",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden">
      {/* Grid background overlay */}
      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: `linear-gradient(rgba(0,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,255,0.03) 1px, transparent 1px)`,
        backgroundSize: "40px 40px",
      }} />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-5 border-b border-border">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-xl font-bold tracking-wider"
          style={{ color: "hsl(180 100% 50%)" }}
        >
          NEXUSLEARN
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex gap-4"
        >
          <button
            onClick={() => navigate("/login")}
            className="px-5 py-2 text-sm border border-border rounded hover:border-primary transition-colors"
            data-testid="button-login"
          >
            Login
          </button>
          <button
            onClick={() => navigate("/register")}
            className="px-5 py-2 text-sm rounded font-semibold transition-all"
            style={{
              background: "hsl(180 100% 50%)",
              color: "hsl(240 10% 4%)",
              boxShadow: "0 0 20px hsl(180 100% 50% / 0.5)",
            }}
            data-testid="button-get-started"
          >
            Get Started
          </button>
        </motion.div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 flex flex-col items-center text-center px-8 pt-24 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div
            className="inline-block text-xs font-bold tracking-widest px-4 py-1 rounded-full mb-6 border"
            style={{
              color: "hsl(270 100% 70%)",
              borderColor: "hsl(270 100% 60% / 0.4)",
              background: "hsl(270 100% 60% / 0.1)",
            }}
          >
            YEAR 10 STEM LEARNING - REIMAGINED
          </div>

          <h1 className="text-5xl sm:text-7xl font-black tracking-tight mb-6 leading-none">
            STEM Learning<br />
            <span style={{
              background: "linear-gradient(90deg, hsl(180 100% 50%), hsl(270 100% 60%))",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>
              That Hits Different
            </span>
          </h1>

          <p className="text-lg text-muted-foreground max-w-2xl mb-10 leading-relaxed">
            Visual logic puzzles. AI that knows your weak spots. Boss challenges with real rankings.
            This isn't homework. This is the arena.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate("/register")}
              className="px-8 py-4 rounded-lg font-bold text-lg transition-all hover:scale-105"
              style={{
                background: "linear-gradient(135deg, hsl(180 100% 50%), hsl(180 100% 40%))",
                color: "hsl(240 10% 4%)",
                boxShadow: "0 0 40px hsl(180 100% 50% / 0.4)",
              }}
              data-testid="button-hero-cta"
            >
              Enter the Arena
            </button>
            <button
              onClick={() => navigate("/login")}
              className="px-8 py-4 rounded-lg font-bold text-lg border border-border hover:border-primary transition-colors"
              data-testid="button-hero-login"
            >
              Already have an account?
            </button>
          </div>
        </motion.div>

        {/* Floating orbs */}
        <motion.div
          className="absolute top-40 left-20 w-64 h-64 rounded-full pointer-events-none"
          style={{ background: "hsl(180 100% 50% / 0.05)", filter: "blur(60px)" }}
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 4, repeat: Infinity }}
        />
        <motion.div
          className="absolute top-20 right-20 w-80 h-80 rounded-full pointer-events-none"
          style={{ background: "hsl(270 100% 60% / 0.05)", filter: "blur(80px)" }}
          animate={{ scale: [1.2, 1, 1.2], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 5, repeat: Infinity }}
        />
      </section>

      {/* Features */}
      <section className="relative z-10 px-8 pb-24">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className="rounded-xl p-6 border border-border bg-card hover:border-primary transition-all group"
              style={{ boxShadow: "0 0 0 0 hsl(180 100% 50% / 0)" }}
              whileHover={{ boxShadow: "0 0 20px hsl(180 100% 50% / 0.1)" }}
            >
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center mb-4"
                style={{ background: "hsl(180 100% 50% / 0.1)" }}
              >
                <f.icon size={20} style={{ color: "hsl(180 100% 50%)" }} />
              </div>
              <h3 className="font-bold text-lg mb-2">{f.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="relative z-10 text-center px-8 pb-24">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="max-w-2xl mx-auto p-10 rounded-2xl border border-border"
          style={{ background: "hsl(180 100% 50% / 0.03)" }}
        >
          <h2 className="text-3xl font-black mb-4">Ready to Level Up?</h2>
          <p className="text-muted-foreground mb-8">
            Tell us what you're studying this week. The AI does the rest.
          </p>
          <button
            onClick={() => navigate("/register")}
            className="px-8 py-3 rounded-lg font-bold transition-all hover:scale-105"
            style={{
              background: "hsl(270 100% 60%)",
              color: "white",
              boxShadow: "0 0 30px hsl(270 100% 60% / 0.4)",
            }}
            data-testid="button-bottom-cta"
          >
            Start for Free
          </button>
        </motion.div>
      </section>
    </div>
  );
}
