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

async function askDot(message: string, context?: string): Promise<string> {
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
 * Dot — a chubby, premium little study spirit.
 * Round body with soft gradient, big anime eyes with twin highlights,
 * pink blush, tiny smile, and floating sparkles. Designed to look "expensive cute".
 */
export function PipAvatar({ size = 40, mode = "idle" }: { size?: number; mode?: "idle" | "happy" | "thinking" }) {
  const uid = String(size) + "-" + mode;
  const isHappy = mode === "happy";

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" overflow="visible">
      <defs>
        <radialGradient id={`dotBody-${uid}`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#f3e8ff" />
          <stop offset="35%" stopColor="#c4b5fd" />
          <stop offset="70%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#7c3aed" />
        </radialGradient>
        <radialGradient id={`dotGlow-${uid}`} cx="50%" cy="55%" r="55%">
          <stop offset="0%" stopColor="#a78bfa" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#a78bfa" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`dotShine-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="white" stopOpacity="0.45" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft purple glow halo */}
      <circle cx="32" cy="36" r="28" fill={`url(#dotGlow-${uid})`} />

      {/* Floating sparkles around — happier when celebrating */}
      <motion.g
        animate={isHappy
          ? { opacity: [0.4, 1, 0.4], rotate: [0, 360] }
          : { opacity: [0.3, 0.7, 0.3] }
        }
        transition={isHappy
          ? { duration: 1.6, repeat: Infinity, ease: "linear" }
          : { duration: 3, repeat: Infinity, ease: "easeInOut" }
        }
        style={{ transformOrigin: "32px 36px" }}
      >
        <circle cx="52" cy="14" r="1.4" fill="#fde68a" />
        <circle cx="11" cy="18" r="1.1" fill="#a5f3fc" />
        <circle cx="56" cy="42" r="1" fill="#fbcfe8" />
        <circle cx="8" cy="44" r="1.2" fill="#c4b5fd" />
      </motion.g>

      {/* Body — chubby sphere, gentle breathing */}
      <motion.g
        animate={isHappy
          ? { scale: [1, 1.1, 0.94, 1.07, 1], rotate: [0, -6, 6, -3, 0] }
          : { scale: [1, 1.025, 1] }
        }
        transition={isHappy
          ? { duration: 0.65, repeat: Infinity, ease: "easeInOut" }
          : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
        }
        style={{ transformOrigin: "32px 38px" }}
      >
        {/* Soft shadow underneath */}
        <ellipse cx="32" cy="58" rx="18" ry="2.5" fill="rgba(0,0,0,0.3)" />

        {/* Main round body */}
        <circle cx="32" cy="34" r="22" fill={`url(#dotBody-${uid})`} />

        {/* Big diffuse top highlight — gives chubby 3D feel */}
        <ellipse cx="24" cy="22" rx="12" ry="7" fill={`url(#dotShine-${uid})`} />

        {/* Crisp little reflection dot near top-right */}
        <ellipse cx="42" cy="19" rx="2.6" ry="1.6" fill="white" opacity="0.7" />

        {/* Pink blush cheeks */}
        <ellipse cx="16" cy="38" rx="3.6" ry="2.4" fill="#f472b6" opacity="0.55" />
        <ellipse cx="48" cy="38" rx="3.6" ry="2.4" fill="#f472b6" opacity="0.55" />

        {/* Eyes — big chubby with TWO highlights each (cuteness secret) */}
        <motion.g
          animate={isHappy
            ? { scaleY: [1, 0.25, 1, 0.4, 1] }
            : { scaleY: [1, 1, 1, 0.1, 1] }
          }
          transition={isHappy
            ? { duration: 0.8, repeat: Infinity, ease: "easeInOut" }
            : { duration: 5, repeat: Infinity, ease: "easeInOut", times: [0, 0.85, 0.92, 0.96, 1] }
          }
          style={{ transformOrigin: "32px 32px" }}
        >
          {/* Eye whites (tiny rim) */}
          <ellipse cx="24" cy="32" rx="5" ry="6" fill="#1a0d2e" />
          <ellipse cx="40" cy="32" rx="5" ry="6" fill="#1a0d2e" />

          {/* Main highlight — top right of pupil */}
          <ellipse cx="25.6" cy="29.8" rx="1.9" ry="2.4" fill="white" />
          <ellipse cx="41.6" cy="29.8" rx="1.9" ry="2.4" fill="white" />

          {/* Small lower highlight — the cute factor */}
          <circle cx="22.6" cy="34.3" r="0.95" fill="white" />
          <circle cx="38.6" cy="34.3" r="0.95" fill="white" />
        </motion.g>

        {/* Mouth */}
        {isHappy ? (
          /* Happy open smile with tongue */
          <g>
            <path
              d="M27 42 Q32 47 37 42 Q37 45.5 32 45.5 Q27 45.5 27 42 Z"
              fill="#1a0d2e"
            />
            <ellipse cx="32" cy="44.8" rx="2.2" ry="1.2" fill="#f472b6" />
          </g>
        ) : (
          /* Soft tiny smile */
          <path
            d="M28.5 42 Q32 44.2 35.5 42"
            stroke="#1a0d2e"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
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

  useEffect(() => {
    if (!location.startsWith("/study")) {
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
    const reply = await askDot(text, context);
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
                }}>Dot</p>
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
                placeholder="Ask Dot..."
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

      <motion.button
        onClick={() => { setOpen(o => !o); setBubble(null); }}
        className="pointer-events-auto w-14 h-14 flex items-center justify-center"
        style={{ filter: "drop-shadow(0 6px 18px rgba(168,85,247,0.45))" }}
        aria-label="Open Dot"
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
