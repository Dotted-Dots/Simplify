import { useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useRegister } from "@workspace/api-client-react";
import { setToken } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

const TOPIC_CHIPS = [
  "Ionic Bonding", "Quadratics", "Forces & Newton", "Cell Division",
  "Trigonometry", "Waves & EM Spectrum", "Genetics", "Electricity",
  "Photosynthesis", "Circuits",
];

export default function Register() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [age, setAge] = useState<string>("");
  const [weeklyTopic, setWeeklyTopic] = useState("");

  const registerMutation = useRegister({
    mutation: {
      onSuccess(data) { setToken(data.token); navigate("/dashboard"); },
      onError(err: any) {
        toast({
          title: "Registration failed",
          description: err?.data?.error ?? err?.message ?? "Something went wrong.",
          variant: "destructive",
        });
      },
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!weeklyTopic.trim()) {
      toast({ title: "Choose your topic", description: "Tell Dot what you're studying this week.", variant: "destructive" });
      return;
    }
    const ageNum = age ? parseInt(age, 10) : undefined;
    if (age && (isNaN(ageNum!) || ageNum! < 10 || ageNum! > 25)) {
      toast({ title: "Invalid age", description: "Please enter an age between 10 and 25.", variant: "destructive" });
      return;
    }
    registerMutation.mutate({ data: { username, email, password, weeklyTopic, ...(ageNum ? { age: ageNum } as any : {}) } });
  }

  const inputStyle = {
    background: "rgba(255,255,255,0.06)",
    border: "1px solid rgba(255,255,255,0.1)",
    color: "hsl(220 14% 88%)",
  };

  const yearGroupHint = age ? (() => {
    const a = parseInt(age, 10);
    if (a >= 17) return { label: "A-Level / Year 12+", color: "hsl(38 90% 60%)" };
    if (a === 16) return { label: "GCSE Year 11", color: "hsl(320 80% 70%)" };
    return { label: "GCSE Year 10", color: "hsl(191 85% 55%)" };
  })() : null;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 relative" style={{ background: "#1A1A1B" }}>
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(168,85,247,0.12) 0%, transparent 70%)", filter: "blur(40px)" }} />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(20,178,220,0.12) 0%, transparent 70%)", filter: "blur(40px)" }} />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        className="w-full max-w-sm relative"
      >
        <div className="text-center mb-8">
          <button onClick={() => navigate("/")} className="logo-script text-3xl mb-2 block mx-auto" style={{ color: "white" }}>
            Simplify
          </button>
          <p className="text-sm" style={{ color: "hsl(240 5% 60%)" }}>Create your account — it takes 30 seconds.</p>
        </div>

        <div
          className="rounded-2xl p-7"
          style={{
            background: "rgba(255,255,255,0.04)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            border: "1px solid rgba(255,255,255,0.1)",
            boxShadow: "0 16px 48px rgba(0,0,0,0.4)",
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(240 5% 60%)" }}>Username</label>
              <input type="text" value={username} onChange={e => setUsername(e.target.value)} required maxLength={40} className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={inputStyle} placeholder="CuriousScientist" data-testid="input-username" />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(240 5% 60%)" }}>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={inputStyle} placeholder="you@school.ac.uk" data-testid="input-email" />
              <p className="text-[10px] mt-1" style={{ color: "hsl(240 5% 45%)" }}>We verify the domain exists.</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(240 5% 60%)" }}>Age</label>
                <input
                  type="number"
                  min={10}
                  max={25}
                  value={age}
                  onChange={e => setAge(e.target.value)}
                  required
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                  style={inputStyle}
                  placeholder="15"
                  data-testid="input-age"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(240 5% 60%)" }}>Password</label>
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} className="w-full rounded-xl px-4 py-3 text-sm outline-none" style={inputStyle} placeholder="••••••••" data-testid="input-password" />
              </div>
            </div>
            {yearGroupHint && (
              <div className="text-xs flex items-center gap-2 -mt-2">
                <span style={{ color: "hsl(240 5% 50%)" }}>Difficulty tuned to:</span>
                <span className="font-semibold px-2 py-0.5 rounded-full"
                  style={{ background: `${yearGroupHint.color}18`, color: yearGroupHint.color, border: `1px solid ${yearGroupHint.color}40` }}>
                  {yearGroupHint.label}
                </span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(191 85% 55%)" }}>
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
                      ? { background: "linear-gradient(135deg, hsl(270 80% 58%), hsl(191 85% 50%))", color: "white" }
                      : { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "hsl(240 5% 65%)" }}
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
              style={{
                background: "linear-gradient(135deg, hsl(270 80% 58%), hsl(191 85% 50%))",
                color: "white",
                boxShadow: "0 6px 18px rgba(168,85,247,0.35)",
              }}
              data-testid="button-submit"
            >
              {registerMutation.isPending ? "Creating account..." : "Start learning"}
            </button>
          </form>
        </div>

        <p className="text-center text-sm mt-5" style={{ color: "hsl(240 5% 60%)" }}>
          Have an account?{" "}
          <button onClick={() => navigate("/login")} className="font-medium hover:underline" style={{ color: "hsl(191 85% 60%)" }} data-testid="link-login">
            Sign in
          </button>
        </p>
      </motion.div>
    </div>
  );
}
