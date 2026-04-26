import { useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import { setToken } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

export default function Login() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const loginMutation = useLogin({
    mutation: {
      onSuccess(data) { setToken(data.token); navigate("/dashboard"); },
      onError(err: any) {
        toast({ title: "Sign in failed", description: err?.data?.error ?? "Invalid email or password.", variant: "destructive" });
      },
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    loginMutation.mutate({ data: { email, password } });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative" style={{ background: "#1A1A1B" }}>
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(168,85,247,0.12) 0%, transparent 70%)", filter: "blur(40px)" }} />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] rounded-full"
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
          <p className="text-sm" style={{ color: "hsl(240 5% 60%)" }}>Good to see you back.</p>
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
              <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(240 5% 60%)" }}>Email</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)} required
                className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "hsl(220 14% 88%)" }}
                placeholder="you@school.ac.uk" data-testid="input-email"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium" style={{ color: "hsl(240 5% 60%)" }}>Password</label>
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="text-xs hover:underline transition-all"
                  style={{ color: "hsl(270 80% 70%)" }}
                  data-testid="link-forgot-password"
                >
                  Forgot?
                </button>
              </div>
              <input
                type="password" value={password} onChange={e => setPassword(e.target.value)} required
                className="w-full rounded-xl px-4 py-3 text-sm outline-none transition-all"
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "hsl(220 14% 88%)" }}
                placeholder="••••••••" data-testid="input-password"
              />
            </div>

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="w-full py-3 rounded-xl font-semibold text-sm btn-elevate transition-all disabled:opacity-50 mt-2"
              style={{
                background: "linear-gradient(135deg, hsl(270 80% 58%), hsl(191 85% 50%))",
                color: "white",
                boxShadow: "0 6px 18px rgba(168,85,247,0.35)",
              }}
              data-testid="button-submit"
            >
              {loginMutation.isPending ? "Signing in..." : "Sign in"}
            </button>
          </form>
        </div>

        <p className="text-center text-sm mt-5" style={{ color: "hsl(240 5% 60%)" }}>
          No account?{" "}
          <button onClick={() => navigate("/register")} className="font-medium hover:underline transition-all" style={{ color: "hsl(191 85% 60%)" }} data-testid="link-register">
            Create one
          </button>
        </p>
      </motion.div>
    </div>
  );
}
