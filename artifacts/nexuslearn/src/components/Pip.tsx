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

export default function Pip() {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ from: "pip" | "user"; text: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const showOnRoutes = ["/dashboard", "/study", "/boss", "/library", "/leaderboard"];
  const visible = isLoggedIn() && showOnRoutes.some(r => location.startsWith(r) || location === r);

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
            {/* Header */}
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/[0.06]">
              <PipAvatar size={28} />
              <div>
                <p className="text-sm font-semibold" style={{ color: "hsl(158 60% 60%)" }}>Pip</p>
                <p className="text-xs" style={{ color: "hsl(240 5% 55%)" }}>Study companion</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="ml-auto text-muted-foreground hover:text-foreground transition-colors"
              >
                <X size={14} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto max-h-60 px-3 py-3 space-y-2" style={{ scrollbarWidth: "none" }}>
              {messages.length === 0 && (
                <p className="text-xs text-center py-4" style={{ color: "hsl(240 5% 50%)" }}>
                  Ask me anything about your study topic.
                </p>
              )}
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className="max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-snug"
                    style={
                      m.from === "pip"
                        ? { background: "rgba(255,255,255,0.06)", color: "hsl(220 14% 85%)" }
                        : { background: "hsl(158 60% 60%)", color: "hsl(240 3% 8%)" }
                    }
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl px-3 py-2" style={{ background: "rgba(255,255,255,0.06)" }}>
                    <motion.div
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className="flex gap-1"
                    >
                      {[0, 1, 2].map(i => (
                        <div
                          key={i}
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ background: "hsl(158 60% 60%)", animationDelay: `${i * 0.15}s` }}
                        />
                      ))}
                    </motion.div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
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
              <button
                onClick={send}
                disabled={!input.trim() || loading}
                className="transition-opacity disabled:opacity-30"
                data-testid="pip-send"
              >
                <Send size={14} style={{ color: "hsl(158 60% 60%)" }} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pip avatar button */}
      <motion.button
        onClick={() => { setOpen(o => !o); setBubble(null); }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        className="pointer-events-auto w-14 h-14 flex items-center justify-center"
        style={{ filter: "drop-shadow(0 4px 16px rgba(0,0,0,0.5))" }}
        aria-label="Open Pip"
        data-testid="pip-button"
      >
        <PipAvatar size={56} />
      </motion.button>
    </div>
  );
}

export function PipAvatar({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse
        cx="28" cy="30" rx="22" ry="20"
        fill="rgba(255,255,255,0.08)"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1"
      />
      <ellipse
        cx="28" cy="30" rx="22" ry="20"
        fill="url(#pipGrad)"
      />
      {/* Eyes */}
      <ellipse cx="21" cy="27" rx="2.5" ry="3" fill="hsl(220 14% 88%)" />
      <ellipse cx="35" cy="27" rx="2.5" ry="3" fill="hsl(220 14% 88%)" />
      <circle cx="22" cy="27" r="1.2" fill="hsl(240 3% 12%)" />
      <circle cx="36" cy="27" r="1.2" fill="hsl(240 3% 12%)" />
      {/* Calm smile */}
      <path d="M22 34 Q28 37.5 34 34" stroke="hsl(220 14% 72%)" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      {/* Cheek glow */}
      <ellipse cx="17" cy="32" rx="3" ry="2" fill="hsl(158 60% 60%)" opacity="0.2" />
      <ellipse cx="39" cy="32" rx="3" ry="2" fill="hsl(158 60% 60%)" opacity="0.2" />
      <defs>
        <radialGradient id="pipGrad" cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor="hsl(240 6% 22%)" />
          <stop offset="100%" stopColor="hsl(240 5% 14%)" />
        </radialGradient>
      </defs>
    </svg>
  );
}
