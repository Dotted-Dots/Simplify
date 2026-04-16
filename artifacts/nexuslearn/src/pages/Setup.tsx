import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { isLoggedIn } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetCurrentUserQueryKey } from "@workspace/api-client-react";

const TOPIC_CHIPS = [
  "Ionic Bonding", "Quadratics", "Forces & Newton", "Cell Division",
  "Trigonometry", "Waves & EM Spectrum", "Genetics", "Electricity",
  "Menstruation Cycle", "Circuits", "Simultaneous Equations", "Acids & Bases",
];

export default function Setup() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [topic, setTopic] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (!isLoggedIn()) navigate("/login"); }, [navigate]);

  async function handleSave() {
    if (!topic.trim()) {
      toast({ title: "Choose a topic", description: "Let Pip know what you're studying this week.", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const token = localStorage.getItem("nexuslearn_token");
      const res = await fetch("/api/progress/set-topic", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ weeklyTopic: topic }),
      });
      if (!res.ok) throw new Error("Failed to save topic");
      queryClient.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() });
      navigate("/dashboard");
    } catch {
      toast({ title: "Something went wrong", description: "Could not save your topic.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "#1A1A1B" }}>
      <div className="fixed inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse 60% 50% at 50% 0%, rgba(95,218,160,0.05) 0%, transparent 70%)" }} />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-sm relative"
      >
        <div className="text-center mb-8">
          <p className="logo-script text-3xl mb-2" style={{ color: "hsl(158 60% 62%)" }}>One last thing</p>
          <p className="text-sm" style={{ color: "hsl(240 5% 50%)" }}>What are you studying this week? Pip will build your sessions around it.</p>
        </div>

        <div className="rounded-2xl p-7" style={{
          background: "rgba(255,255,255,0.04)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 16px 48px rgba(0,0,0,0.4)",
        }}>
          <input
            type="text"
            value={topic}
            onChange={e => setTopic(e.target.value)}
            className="w-full rounded-xl px-4 py-3 text-sm outline-none mb-4"
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "hsl(220 14% 88%)",
            }}
            placeholder="e.g. Ionic Bonding, Quadratics..."
            data-testid="input-topic"
          />
          <div className="flex flex-wrap gap-1.5 mb-5">
            {TOPIC_CHIPS.map(t => (
              <button
                key={t}
                type="button"
                onClick={() => setTopic(t)}
                className="text-xs px-2.5 py-1 rounded-full transition-all"
                style={topic === t
                  ? { background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }
                  : { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)", color: "hsl(240 5% 55%)" }}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            onClick={handleSave}
            disabled={saving || !topic.trim()}
            className="w-full py-3 rounded-xl font-semibold text-sm btn-elevate disabled:opacity-50"
            style={{ background: "hsl(158 60% 58%)", color: "hsl(240 3% 8%)" }}
            data-testid="button-save"
          >
            {saving ? "Saving..." : "Let's go"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
