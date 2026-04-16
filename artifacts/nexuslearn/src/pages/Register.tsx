import { useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useRegister } from "@workspace/api-client-react";
import { setToken } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import GoogleButton from "@/components/GoogleButton";

const TOPIC_CHIPS = [
  "Ionic Bonding", "Quadratics", "Forces & Newton", "Cell Division",
  "Trigonometry", "Waves & EM Spectrum", "Genetics", "Electricity",
  "Menstruation Cycle", "Circuits",
];

export default function Register() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [weeklyTopic, setWeeklyTopic] = useState("");

  const registerMutation = useRegister({
    mutation: {
      onSuccess(data) { setToken(data.token); navigate("/dashboard"); },
      onError(err: any) {
        toast({ title: "Registration failed", description: err?.data?.error ?? "Something went wrong.", variant: "destructive" });
      },
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!weeklyTopic.trim()) {
      toast({ title: "Choose your topic", description: "Tell Pip what you're studying this week.", variant: "destructive" });
      return;
    }
    registerMutation.mutate({ data: { username, email, password, weeklyTopic } });
  }

  const inputStyle = {
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.08)",
    color: "hsl(220 14% 88%)",
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10" style={{ background: "#1A1A1B" }}>
      <div
        className="fixed inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse 60% 50% at 50% 0%, rgba(95,218,160,0.05) 0%, transparent 70%)" }}
      />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-sm relative"
      >
        <div className="text-center mb-8">
          <button onClick={() => navigate("/")} className="logo-script text-3xl mb-2 block mx-auto" style={{ color: "hsl(158 60% 62%)" }}>
            Simplify
          </button>
          <p className="text-sm" style={{ color: "hsl(240 5% 50%)" }}>Create your account — it takes 30 seconds.</p>
        </div>

        <div
          className="rounded-2xl p-7"
          style={{ background: "rgba(255,255,255,0.04)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", border: "1px solid rgba(255,255,255,0.08)", boxShadow: "0 16px 48px rgba(0,0,0,0.4)" }}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(240 5% 55%)" }}>Username</label>
              <input type="text" value={username} onChange={e => setUsername(e.target.value)} required className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={inputStyle} placeholder="CuriousScientist" data-testid="input-username" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(240 5% 55%)" }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={inputStyle} placeholder="you@school.ac.uk" data-testid="input-email" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(240 5% 55%)" }}>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={inputStyle} placeholder="••••••••" data-testid="input-password" />
            </div>

            {/* Topic */}
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(158 60% 60%)" }}>
                What are you studying this week?
              </label>
              <input
                type="text"
                value={weeklyTopic}
                onChange={e => setWeeklyTopic(e.target.value)}
                required
                className="w-full rounded-xl px-4 py-3 text-sm outline-none mb-2.5"
                style={inputStyle}
                placeholder="e.g. Ionic Bonding, Quadratics..."
                data-testid="input-weekly-topic"
              />
              <div className="flex flex-wrap gap-1.5">
                {TOPIC_CHIPS.map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setWeeklyTopic(t)}
                    className="text-xs px-2.5 py-1 rounded-full transition-all"
                    style={weeklyTopic === t
                      ? { background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }
                      : { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(240 5% 55%)" }}
                    data-testid={`chip-topic-${t}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={registerMutation.isPending}
              className="w-full py-3 rounded-xl font-semibold text-sm btn-elevate disabled:opacity-50 mt-1"
              style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }}
              data-testid="button-submit"
            >
              {registerMutation.isPending ? "Creating account..." : "Start learning"}
            </button>
          </form>

          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.08)" }} />
            <span className="text-xs" style={{ color: "hsl(240 5% 40%)" }}>or</span>
            <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.08)" }} />
          </div>

          <GoogleButton label="Sign up with Google" />
        </div>

        <p className="text-center text-sm mt-5" style={{ color: "hsl(240 5% 50%)" }}>
          Have an account?{" "}
          <button onClick={() => navigate("/login")} className="font-medium hover:underline" style={{ color: "hsl(158 60% 62%)" }} data-testid="link-login">
            Sign in
          </button>
        </p>
      </motion.div>
    </div>
  );
}
