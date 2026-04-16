import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { isLoggedIn } from "@/lib/auth";
import { Send, X } from "lucide-react";

const DASHBOARD_MESSAGES = [
  "Hey! Ready to pick up where you left off?",
  "You're on a roll. One focused session and your skills compound.",
  "The more you study, the better I get at helping you. Let's go.",
  "I've spotted a few weak areas worth polishing. Hit 'Begin Focus Session' when ready.",
  "Consistency beats intensity. Even 10 minutes today adds up.",
];

// Blob morph paths — all 4-segment cubic bezier, same structure
const BLOB_IDLE   = "M26 6 C38 2 52 14 52 28 C52 42 40 54 28 52 C14 52 2 42 4 28 C4 14 14 10 26 6 Z";
const BLOB_VAR1   = "M28 8 C40 4 54 16 50 30 C46 44 38 54 24 50 C10 48 2 38 4 24 C8 10 16 12 28 8 Z";
const BLOB_VAR2   = "M24 4 C38 2 52 12 52 26 C52 40 42 56 28 52 C16 54 2 44 6 28 C4 12 12 6 24 4 Z";
const BLOB_HAPPY1 = "M30 4 C44 2 56 14 54 28 C52 44 42 58 26 54 C12 52 0 40 2 26 C4 12 16 6 30 4 Z";
const BLOB_HAPPY2 = "M26 4 C40 0 58 12 56 28 C54 44 40 58 26 54 C10 52 -2 42 2 26 C6 10 12 8 26 4 Z";

async function askPip(message: string, context?: string): Promise<string> {
  const token = localStorage.getItem("nexuslearn_token");
  try {
    const res = await fetch("/api/pip/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ message, context }),
    });
    const data = await res.json();
    return data.reply ?? "Hmm, let me think...";
  } catch {
    return "My connection's a bit spotty. Try again in a sec.";
  }
}

export function PipAvatar({ size = 40, mode = "idle" }: { size?: number; mode?: "idle" | "happy" | "thinking" }) {
  const idleSeq = [BLOB_IDLE, BLOB_VAR1, BLOB_VAR2, BLOB_IDLE];
  const happySeq = [BLOB_IDLE, BLOB_HAPPY1, BLOB_HAPPY2, BLOB_HAPPY1, BLOB_VAR1, BLOB_HAPPY2, BLOB_VAR2, BLOB_IDLE];

  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg" overflow="visible">
      <defs>
        <radialGradient id={`pipGrad-${size}`} cx="38%" cy="28%" r="72%" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="56" y2="56">
          <stop offset="0%"   stopColor="#c084fc" />
          <stop offset="42%"  stopColor="#22d3ee" />
          <stop offset="100%" stopColor="#f472b6" />
        </radialGradient>
        <radialGradient id={`pipGlow-${size}`} cx="50%" cy="50%" r="60%">
          <stop offset="0%"   stopColor="#a855f7" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
        </radialGradient>
        <filter id={`pipShadow-${size}`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Glow halo behind blob */}
      <ellipse
        cx="28" cy="30" rx="22" ry="20"
        fill={`url(#pipGlow-${size})`}
        opacity="0.7"
      />

      {/* Main morphing blob */}
      <motion.path
        d={BLOB_IDLE}
        fill={`url(#pipGrad-${size})`}
        filter={`url(#pipShadow-${size})`}
        animate={{ d: mode === "happy" ? happySeq : idleSeq }}
        transition={{
          duration: mode === "happy" ? 0.9 : 5,
          repeat: Infinity,
          ease: "easeInOut",
          repeatType: "loop",
        }}
      />

      {/* Highlight sheen */}
      <motion.ellipse
        cx="21" cy="16" rx="7" ry="4"
        fill="white" opacity="0.15"
        animate={{ cx: [21, 22, 20, 21], opacity: [0.15, 0.22, 0.12, 0.15] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Eyes */}
      <motion.circle
        cx="21" cy="25" r={size >= 40 ? 3 : 2}
        fill="white" opacity="0.92"
        animate={{ cy: mode === "happy" ? [25, 23, 25, 24, 25] : [25, 24.5, 25] }}
        transition={{ duration: mode === "happy" ? 0.4 : 3.5, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.circle
        cx="35" cy="25" r={size >= 40 ? 3 : 2}
        fill="white" opacity="0.92"
        animate={{ cy: mode === "happy" ? [25, 23, 25, 24, 25] : [25, 24.5, 25] }}
        transition={{ duration: mode === "happy" ? 0.4 : 3.5, repeat: Infinity, ease: "easeInOut", delay: 0.15 }}
      />

      {/* Pupils */}
      <motion.circle
        cx="22" cy="26" r={size >= 40 ? 1.5 : 1}
        fill="rgba(15,10,30,0.85)"
        animate={{ cx: mode === "happy" ? [22, 21, 23, 22] : [22, 22.5, 21.5, 22] }}
        transition={{ duration: mode === "happy" ? 0.5 : 4, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.circle
        cx="36" cy="26" r={size >= 40 ? 1.5 : 1}
        fill="rgba(15,10,30,0.85)"
        animate={{ cx: mode === "happy" ? [36, 35, 37, 36] : [36, 36.5, 35.5, 36] }}
        transition={{ duration: mode === "happy" ? 0.5 : 4, repeat: Infinity, ease: "easeInOut", delay: 0.1 }}
      />

      {/* Happy smile */}
      {mode === "happy" && (
        <motion.path
          d="M21 33 Q28 38 35 33"
          stroke="white" strokeWidth="1.6" strokeLinecap="round" fill="none"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.8, 1] }}
          transition={{ duration: 0.3 }}
          opacity="0.8"
        />
      )}

      {/* Neutral smile (idle) */}
      {mode !== "happy" && (
        <path d="M22 33 Q28 36 34 33" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" strokeLinecap="round" fill="none" />
      )}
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
              background: "rgba(255,255,255,0.07)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "hsl(220 14% 88%)",
              boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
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
              background: "rgba(30,30,32,0.88)",
              backdropFilter: "blur(16px)",
              WebkitBackdropFilter: "blur(16px)",
              border: "1px solid rgba(255,255,255,0.09)",
              boxShadow: "0 16px 48px rgba(0,0,0,0.5)",
            }}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/[0.06]">
              <PipAvatar size={28} mode={mode} />
              <div>
                <p className="text-sm font-semibold" style={{ color: "hsl(191 85% 55%)" }}>Pip</p>
                <p className="text-xs" style={{ color: "hsl(240 5% 55%)" }}>Study companion</p>
              </div>
              <button onClick={() => setOpen(false)} className="ml-auto text-muted-foreground hover:text-foreground transition-colors">
                <X size={14} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto max-h-60 px-3 py-3 space-y-2" style={{ scrollbarWidth: "none" }}>
              {messages.length === 0 && (
                <p className="text-xs text-center py-4" style={{ color: "hsl(240 5% 50%)" }}>
                  Ask me anything about your study topic.
                </p>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className="max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-snug"
                    style={
                      m.from === "pip"
                        ? { background: "rgba(255,255,255,0.06)", color: "hsl(220 14% 85%)" }
                        : { background: "hsl(191 85% 55%)", color: "hsl(240 3% 8%)" }
                    }
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl px-3 py-2" style={{ background: "rgba(255,255,255,0.06)" }}>
                    <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1, repeat: Infinity }} className="flex gap-1">
                      {[0, 1, 2].map(i => (
                        <div key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: "hsl(270 80% 70%)", animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </motion.div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="px-3 py-2.5 border-t border-white/[0.06] flex gap-2">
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
        className="pointer-events-auto w-16 h-16 flex items-center justify-center"
        style={{ filter: "drop-shadow(0 6px 20px rgba(168,85,247,0.4))" }}
        aria-label="Open Pip"
        data-testid="pip-button"
        animate={celebrating ? {
          y: [0, -18, 4, -14, 2, -8, 0],
          rotate: [0, -12, 12, -8, 8, -4, 0],
          scale: [1, 1.2, 0.92, 1.15, 0.95, 1.08, 1],
        } : {
          y: [0, -6, 0],
          rotate: [0, 0, 0],
          scale: [1, 1, 1],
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
        <PipAvatar size={62} mode={mode} />
      </motion.button>
    </div>
  );
}
