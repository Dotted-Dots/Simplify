import { useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useRegister } from "@workspace/api-client-react";
import { setToken } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Sparkles } from "lucide-react";

const TOPIC_SUGGESTIONS = [
  "Ionic Bonding", "Algebra & Quadratics", "Forces & Newton's Laws",
  "Cell Division", "Trigonometry", "Waves & Electromagnetic Spectrum",
  "Genetic Inheritance", "Simultaneous Equations", "Electricity & Circuits",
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
      onSuccess(data) {
        setToken(data.token);
        navigate("/study");
      },
      onError(err: any) {
        toast({
          title: "Registration failed",
          description: err?.data?.error ?? "Something went wrong.",
          variant: "destructive",
        });
      },
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!weeklyTopic.trim()) {
      toast({ title: "Enter your topic", description: "Tell us what you're studying this week!", variant: "destructive" });
      return;
    }
    registerMutation.mutate({ data: { username, email, password, weeklyTopic } });
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(ellipse at 30% 30%, hsl(180 100% 50% / 0.07) 0%, transparent 60%),
            radial-gradient(ellipse at 70% 70%, hsl(270 100% 60% / 0.07) 0%, transparent 60%)`,
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative w-full max-w-md"
      >
        <div className="rounded-2xl border border-border p-8" style={{ background: "hsl(240 10% 6%)" }}>
          <div className="text-center mb-8">
            <button
              onClick={() => navigate("/")}
              className="text-xl font-black tracking-wider mb-2 block mx-auto"
              style={{ color: "hsl(180 100% 50%)" }}
            >
              SIMPLIFY
            </button>
            <h1 className="text-2xl font-bold mb-1">Create your account</h1>
            <p className="text-muted-foreground text-sm">Your STEM journey starts now</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5 text-muted-foreground">Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
                className="w-full rounded-lg px-4 py-3 text-sm border border-border bg-muted focus:outline-none focus:border-primary transition-colors"
                style={{ color: "hsl(0 0% 98%)" }}
                placeholder="CyberScientist42"
                data-testid="input-username"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5 text-muted-foreground">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full rounded-lg px-4 py-3 text-sm border border-border bg-muted focus:outline-none focus:border-primary transition-colors"
                style={{ color: "hsl(0 0% 98%)" }}
                placeholder="you@school.ac.uk"
                data-testid="input-email"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1.5 text-muted-foreground">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full rounded-lg px-4 py-3 text-sm border border-border bg-muted focus:outline-none focus:border-primary transition-colors"
                style={{ color: "hsl(0 0% 98%)" }}
                placeholder="••••••••"
                data-testid="input-password"
              />
            </div>

            {/* Key onboarding question */}
            <div
              className="rounded-xl p-4 border"
              style={{ borderColor: "hsl(180 100% 50% / 0.4)", background: "hsl(180 100% 50% / 0.05)" }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={16} style={{ color: "hsl(180 100% 50%)" }} />
                <label className="text-sm font-bold" style={{ color: "hsl(180 100% 50%)" }}>
                  What are you studying this week?
                </label>
              </div>
              <input
                type="text"
                value={weeklyTopic}
                onChange={e => setWeeklyTopic(e.target.value)}
                required
                className="w-full rounded-lg px-4 py-3 text-sm border border-border bg-muted focus:outline-none focus:border-primary transition-colors mb-3"
                style={{ color: "hsl(0 0% 98%)" }}
                placeholder="e.g. Ionic Bonding, Quadratics, Forces..."
                data-testid="input-weekly-topic"
              />
              <div className="flex flex-wrap gap-1.5">
                {TOPIC_SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setWeeklyTopic(s)}
                    className="text-xs px-2.5 py-1 rounded-full border border-border hover:border-primary transition-colors"
                    style={weeklyTopic === s ? {
                      background: "hsl(180 100% 50%)",
                      color: "hsl(240 10% 4%)",
                      borderColor: "hsl(180 100% 50%)",
                    } : {}}
                    data-testid={`button-topic-${s.replace(/\s+/g, "-").toLowerCase()}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={registerMutation.isPending}
              className="w-full py-3 rounded-lg font-bold text-sm transition-all hover:scale-[1.02] disabled:opacity-50 disabled:scale-100"
              style={{
                background: "linear-gradient(135deg, hsl(270 100% 60%), hsl(270 100% 48%))",
                color: "white",
                boxShadow: "0 0 24px hsl(270 100% 60% / 0.4)",
              }}
              data-testid="button-submit"
            >
              {registerMutation.isPending ? "Creating account..." : "Start Learning"}
            </button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Already have an account?{" "}
            <button
              onClick={() => navigate("/login")}
              className="font-semibold hover:underline"
              style={{ color: "hsl(180 100% 50%)" }}
              data-testid="link-login"
            >
              Log in
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
