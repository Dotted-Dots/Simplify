import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { isLoggedIn } from "@/lib/auth";
import { Send, X } from "lucide-react";

const DASHBOARD_MESSAGES = [
  "Hey! Ready to pick up where you left off?",
  "You're on a roll. One focused session and your skills compound.",
  "The more you study, the better I get at helping you. Let's go.",
  "Hit 'Begin Focus Session' when you're ready — I've got hints lined up.",
  "Consistency beats intensity. Even 10 minutes today adds up.",
];

const CONTEXT_KEY = "pip_current_question";

type CurrentQuestion = {
  questionText?: string;
  options?: string[];
  topic?: string;
  type?: string;
  attempts?: number;
};

function readCurrentQuestion(): CurrentQuestion | null {
  try {
    const raw = localStorage.getItem(CONTEXT_KEY);
    return raw ? JSON.parse(raw) as CurrentQuestion : null;
  } catch { return null; }
}

async function askPip(message: string, context?: string): Promise<string> {
  const token = localStorage.getItem("nexuslearn_token");
  const currentQuestion = readCurrentQuestion();
  try {
    const res = await fetch("/api/pip/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ message, context, currentQuestion }),
    });
    const data = await res.json();
    return data.reply ?? "Hmm, let me think...";
  } catch {
    return "My connection's a bit spotty. Try again in a sec.";
  }
}

/**
 * Pip — a cute friendly creature.
 * Cleaner shape, single warm gradient, expressive eyes with shine.
 * No more chaotic blob morphing — just a gentle wobble + breathing scale.
 */
export function PipAvatar({ size = 40, mode = "idle" }: { size?: number; mode?: "idle" | "happy" | "thinking" }) {
  const uid = String(size) + "-" + mode;
  const isHappy = mode === "happy";

  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg" overflow="visible">
      <defs>
        <linearGradient id={`pipBody-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c084fc" />
          <stop offset="55%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
        <radialGradient id={`pipShine-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="white" stopOpacity="0.55" />
          <stop offset="60%" stopColor="white" stopOpacity="0.1" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`pipGlow-${uid}`} cx="50%" cy="55%" r="60%">
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft glow halo */}
      <ellipse cx="28" cy="32" rx="24" ry="22" fill={`url(#pipGlow-${uid})`} opacity="0.6" />

      {/* Body — slightly squashed sphere shape, gentle breathing */}
      <motion.g
        animate={isHappy
          ? { scale: [1, 1.08, 0.95, 1.06, 1], rotate: [0, -3, 3, -2, 0] }
          : { scale: [1, 1.02, 1] }
        }
        transition={isHappy
          ? { duration: 0.7, repeat: Infinity, ease: "easeInOut" }
          : { duration: 2.4, repeat: Infinity, ease: "easeInOut" }
        }
        style={{ transformOrigin: "28px 32px" }}
      >
        {/* Drop shape — like a cute slime */}
        <path
          d="M28 6 C42 6 50 18 50 32 C50 44 40 50 28 50 C16 50 6 44 6 32 C6 18 14 6 28 6 Z"
          fill={`url(#pipBody-${uid})`}
        />
        {/* Top-left highlight */}
        <ellipse cx="20" cy="18" rx="10" ry="6" fill={`url(#pipShine-${uid})`} />

        {/* Cheeks (subtle pink blush) */}
        <ellipse cx="14" cy="34" rx="3.5" ry="2.2" fill="rgba(255,150,180,0.4)" />
        <ellipse cx="42" cy="34" rx="3.5" ry="2.2" fill="rgba(255,150,180,0.4)" />

        {/* Eyes — clean ovals with shine */}
        <motion.g
          animate={isHappy
            ? { scaleY: [1, 0.2, 1, 0.4, 1] }
            : { scaleY: [1, 1, 1, 0.1, 1] }
          }
          transition={isHappy
            ? { duration: 0.8, repeat: Infinity, ease: "easeInOut" }
            : { duration: 5, repeat: Infinity, ease: "easeInOut", times: [0, 0.85, 0.92, 0.96, 1] }
          }
          style={{ transformOrigin: "28px 28px" }}
        >
          <ellipse cx="20" cy="28" rx="3.3" ry="4" fill="white" />
          <ellipse cx="36" cy="28" rx="3.3" ry="4" fill="white" />
          {/* Pupils */}
          <circle cx="20.5" cy="29" r="1.8" fill="#1a0f2e" />
          <circle cx="36.5" cy="29" r="1.8" fill="#1a0f2e" />
          {/* Shine */}
          <circle cx="21.3" cy="27.5" r="0.8" fill="white" />
          <circle cx="37.3" cy="27.5" r="0.8" fill="white" />
        </motion.g>

        {/* Mouth — happy or chill smile */}
        {isHappy ? (
          <path
            d="M22 38 Q28 44 34 38 Q34 42 28 42 Q22 42 22 38 Z"
            fill="#1a0f2e"
            opacity="0.8"
          />
        ) : (
          <path
            d="M24 39 Q28 42 32 39"
            stroke="#1a0f2e"
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.6"
          />
        )}
      </motion.g>
    </svg>
  );
}

export default function Pip() {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ from: "pip" | "user"; text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const celebrateTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showOnRoutes = ["/dashboard", "/study", "/boss", "/library", "/leaderboard"];
  const visible = isLoggedIn() && showOnRoutes.some(r => location.startsWith(r) || location === r);

  // Listen for celebrate events from Study
  useEffect(() => {
    function onCelebrate() {
      if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
      setCelebrating(true);
      celebrateTimer.current = setTimeout(() => setCelebrating(false), 1800);
    }
    window.addEventListener("pip:celebrate", onCelebrate);
    return () => {
      window.removeEventListener("pip:celebrate", onCelebrate);
      if (celebrateTimer.current) clearTimeout(celebrateTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    if (location === "/dashboard") {
      const msg = DASHBOARD_MESSAGES[Math.floor(Math.random() * DASHBOARD_MESSAGES.length)];
      const timer = setTimeout(() => {
        setBubble(msg);
        setTimeout(() => setBubble(null), 6000);
      }, 1800);
      return () => clearTimeout(timer);
    }
  }, [location, visible]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Keep messages clean when navigating away
  useEffect(() => {
    if (!location.startsWith("/study")) {
      // Clear the Pip context once user leaves study area
      try { localStorage.removeItem(CONTEXT_KEY); } catch {}
    }
  }, [location]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");
    setMessages(m => [...m, { from: "user", text }]);
    setLoading(true);
    const context = `User is on the ${location} page.`;
    const reply = await askPip(text, context);
    setMessages(m => [...m, { from: "pip", text: reply }]);
    setLoading(false);
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }

  const mode: "idle" | "happy" = celebrating ? "happy" : "idle";

  if (!visible) return null;

  return (
    <div className="fixed bottom-24 right-5 z-50 flex flex-col items-end gap-2 pointer-events-none">
      {/* Auto speech bubble */}
      <AnimatePresence>
        {bubble && !open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto max-w-[220px] rounded-2xl rounded-br-sm px-4 py-3 text-sm leading-snug"
            style={{
              background: "rgba(168,85,247,0.12)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: "1px solid rgba(168,85,247,0.25)",
              color: "hsl(220 14% 88%)",
              boxShadow: "0 8px 32px rgba(168,85,247,0.2)",
            }}
          >
            {bubble}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-auto w-72 rounded-2xl flex flex-col overflow-hidden"
            style={{
              background: "rgba(30,28,42,0.92)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              border: "1px solid rgba(168,85,247,0.2)",
              boxShadow: "0 16px 48px rgba(0,0,0,0.5), 0 0 32px rgba(168,85,247,0.15)",
            }}
          >
            <div className="flex items-center gap-2.5 px-4 py-3" style={{ borderBottom: "1px solid rgba(168,85,247,0.15)" }}>
              <PipAvatar size={32} mode={mode} />
              <div>
                <p className="text-sm font-semibold" style={{
                  background: "linear-gradient(90deg, hsl(270 80% 70%), hsl(320 80% 70%))",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}>Pip</p>
                <p className="text-[10px]" style={{ color: "hsl(240 5% 55%)" }}>
                  {location.startsWith("/study") ? "Watching your question" : "Study buddy"}
                </p>
              </div>
              <button onClick={() => setOpen(false)} className="ml-auto text-muted-foreground hover:text-foreground transition-colors">
                <X size={14} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto max-h-60 px-3 py-3 space-y-2" style={{ scrollbarWidth: "none" }}>
              {messages.length === 0 && (
                <p className="text-xs text-center py-4 px-2 leading-relaxed" style={{ color: "hsl(240 5% 50%)" }}>
                  {location.startsWith("/study")
                    ? "I can see the question. Ask anything — I won't spoil the answer."
                    : "Ask me anything about your study topic."}
                </p>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className="max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-snug"
                    style={
                      m.from === "pip"
                        ? { background: "rgba(168,85,247,0.1)", border: "1px solid rgba(168,85,247,0.15)", color: "hsl(220 14% 85%)" }
                        : { background: "linear-gradient(135deg, hsl(270 80% 60%), hsl(320 80% 60%))", color: "white" }
                    }
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl px-3 py-2" style={{ background: "rgba(168,85,247,0.1)" }}>
                    <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1, repeat: Infinity }} className="flex gap-1">
                      {[0, 1, 2].map(i => (
                        <div key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: "hsl(270 80% 70%)" }} />
                      ))}
                    </motion.div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="px-3 py-2.5 flex gap-2" style={{ borderTop: "1px solid rgba(168,85,247,0.15)" }}>
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKey}
                placeholder="Ask Pip..."
                className="flex-1 bg-transparent text-xs outline-none placeholder-muted-foreground"
                style={{ color: "hsl(220 14% 88%)" }}
                disabled={loading}
                data-testid="pip-input"
              />
              <button onClick={send} disabled={!input.trim() || loading} className="transition-opacity disabled:opacity-30" data-testid="pip-send">
                <Send size={14} style={{ color: "hsl(270 80% 70%)" }} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pip avatar — floats gently, dances when celebrating */}
      <motion.button
        onClick={() => { setOpen(o => !o); setBubble(null); }}
        className="pointer-events-auto w-14 h-14 flex items-center justify-center"
        style={{ filter: "drop-shadow(0 6px 18px rgba(168,85,247,0.45))" }}
        aria-label="Open Pip"
        data-testid="pip-button"
        animate={celebrating ? {
          y: [0, -16, 4, -12, 2, -6, 0],
          rotate: [0, -10, 10, -7, 7, -3, 0],
        } : {
          y: [0, -5, 0],
        }}
        transition={celebrating ? {
          duration: 1.0,
          ease: "easeInOut",
          times: [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1],
        } : {
          duration: 2.8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        whileHover={!celebrating ? { scale: 1.1 } : {}}
        whileTap={!celebrating ? { scale: 0.93 } : {}}
      >
        <PipAvatar size={52} mode={mode} />
      </motion.button>
    </div>
  );
}
