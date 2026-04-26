import { useState } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { ArrowLeft, Mail } from "lucide-react";

export default function ForgotPassword() {
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverMessage, setServerMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      setServerMessage(data?.message ?? "If that email is on file, we'll send instructions shortly.");
      setSubmitted(true);
    } catch {
      setServerMessage("Couldn't reach the server. Please try again later.");
      setSubmitted(true);
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative" style={{ background: "#1A1A1B" }}>
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-0 w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(236,72,153,0.12) 0%, transparent 70%)", filter: "blur(40px)" }} />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full"
          style={{ background: "radial-gradient(circle, rgba(168,85,247,0.12) 0%, transparent 70%)", filter: "blur(40px)" }} />
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full max-w-sm relative">
        <button
          onClick={() => navigate("/login")}
          className="flex items-center gap-2 text-xs mb-6"
          style={{ color: "hsl(240 5% 55%)" }}
          data-testid="link-back-to-login"
        >
          <ArrowLeft size={12} /> Back to sign in
        </button>

        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center"
            style={{
              background: "linear-gradient(135deg, rgba(236,72,153,0.18), rgba(168,85,247,0.15))",
              border: "1px solid rgba(236,72,153,0.3)",
            }}
          >
            <Mail size={22} style={{ color: "hsl(320 80% 70%)" }} />
          </div>
          <h1 className="logo-script text-3xl mb-2" style={{ color: "white" }}>Forgot password?</h1>
          <p className="text-sm" style={{ color: "hsl(240 5% 60%)" }}>
            Enter your email and we'll help you reset it.
          </p>
        </div>

        {!submitted ? (
          <div
            className="rounded-2xl p-7"
            style={{
              background: "rgba(255,255,255,0.04)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,0.1)",
              boxShadow: "0 16px 48px rgba(0,0,0,0.4)",
            }}
          >
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "hsl(240 5% 60%)" }}>Email</label>
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  className="w-full rounded-xl px-4 py-3 text-sm outline-none"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "hsl(220 14% 88%)" }}
                  placeholder="you@school.ac.uk" data-testid="input-email"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !email.trim()}
                className="w-full py-3 rounded-xl font-semibold text-sm btn-elevate disabled:opacity-50 mt-2"
                style={{
                  background: "linear-gradient(135deg, hsl(320 80% 60%), hsl(270 80% 58%))",
                  color: "white",
                  boxShadow: "0 6px 18px rgba(236,72,153,0.3)",
                }}
                data-testid="button-submit"
              >
                {loading ? "Sending..." : "Send reset instructions"}
              </button>
            </form>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="rounded-2xl p-7 text-center"
            style={{
              background: "linear-gradient(135deg, rgba(236,72,153,0.1), rgba(168,85,247,0.08))",
              border: "1px solid rgba(236,72,153,0.2)",
            }}
          >
            <p className="text-sm leading-relaxed mb-4" style={{ color: "hsl(220 14% 80%)" }}>
              {serverMessage}
            </p>
            <p className="text-xs leading-relaxed mb-5" style={{ color: "hsl(240 5% 55%)" }}>
              Heads up: email sending is being set up. In the meantime, contact support and we'll reset your password manually.
            </p>
            <button
              onClick={() => navigate("/login")}
              className="text-sm font-medium px-4 py-2 rounded-xl"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "hsl(220 14% 80%)",
              }}
              data-testid="button-return-login"
            >
              Return to sign in
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}
