import { useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { useLogin } from "@workspace/api-client-react";
import { setToken } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Zap } from "lucide-react";

export default function Login() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const loginMutation = useLogin({
    mutation: {
      onSuccess(data) {
        setToken(data.token);
        navigate("/dashboard");
      },
      onError(err: any) {
        toast({
          title: "Login failed",
          description: err?.data?.error ?? "Invalid email or password.",
          variant: "destructive",
        });
      },
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    loginMutation.mutate({ data: { email, password } });
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(ellipse at 60% 20%, hsl(270 100% 60% / 0.08) 0%, transparent 60%),
            radial-gradient(ellipse at 20% 80%, hsl(180 100% 50% / 0.06) 0%, transparent 60%)`,
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative w-full max-w-md"
      >
        <div
          className="rounded-2xl border border-border p-8"
          style={{ background: "hsl(240 10% 6%)" }}
        >
          <div className="text-center mb-8">
            <button
              onClick={() => navigate("/")}
              className="text-xl font-black tracking-wider mb-2 block mx-auto"
              style={{ color: "hsl(180 100% 50%)" }}
              data-testid="text-logo"
            >
              SIMPLIFY
            </button>
            <h1 className="text-2xl font-bold mb-1">Welcome back</h1>
            <p className="text-muted-foreground text-sm">Ready to level up?</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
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
                className="w-full rounded-lg px-4 py-3 text-sm border border-border bg-muted focus:outline-none focus:border-primary transition-colors"
                style={{ color: "hsl(0 0% 98%)" }}
                placeholder="••••••••"
                data-testid="input-password"
              />
            </div>

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="w-full py-3 rounded-lg font-bold text-sm transition-all hover:scale-[1.02] disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2"
              style={{
                background: "linear-gradient(135deg, hsl(180 100% 50%), hsl(180 100% 38%))",
                color: "hsl(240 10% 4%)",
                boxShadow: "0 0 24px hsl(180 100% 50% / 0.35)",
              }}
              data-testid="button-submit"
            >
              <Zap size={16} />
              {loginMutation.isPending ? "Logging in..." : "Enter the Arena"}
            </button>
          </form>

          <p className="text-center text-sm text-muted-foreground mt-6">
            No account?{" "}
            <button
              onClick={() => navigate("/register")}
              className="font-semibold hover:underline"
              style={{ color: "hsl(180 100% 50%)" }}
              data-testid="link-register"
            >
              Sign up free
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
