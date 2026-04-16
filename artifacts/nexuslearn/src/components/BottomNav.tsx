import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useAudio } from "@/hooks/use-audio";

const NAV_ITEMS = [
  {
    label: "Dashboard",
    path: "/dashboard",
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect x="2" y="2" width="8" height="8" rx="2" stroke="currentColor" strokeWidth={active ? 1.8 : 1.3} />
        <rect x="12" y="2" width="8" height="8" rx="2" stroke="currentColor" strokeWidth={active ? 1.8 : 1.3} />
        <rect x="2" y="12" width="8" height="8" rx="2" stroke="currentColor" strokeWidth={active ? 1.8 : 1.3} />
        <rect x="12" y="12" width="8" height="8" rx="2" stroke="currentColor" strokeWidth={active ? 1.8 : 1.3} />
      </svg>
    ),
  },
  {
    label: "Library",
    path: "/library",
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <rect x="3" y="4" width="4" height="14" rx="1.5" stroke="currentColor" strokeWidth={active ? 1.8 : 1.3} />
        <rect x="9" y="4" width="4" height="14" rx="1.5" stroke="currentColor" strokeWidth={active ? 1.8 : 1.3} />
        <path d="M15 4 L19 16" stroke="currentColor" strokeWidth={active ? 1.8 : 1.3} strokeLinecap="round" />
      </svg>
    ),
  },
  {
    label: "Sprints",
    path: "/boss",
    icon: (active: boolean) => (
      <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
        <path d="M11 2 L13.5 8.5 L20.5 9.5 L15.5 14.5 L17 21 L11 18 L5 21 L6.5 14.5 L1.5 9.5 L8.5 8.5 Z"
          stroke="currentColor" strokeWidth={active ? 1.8 : 1.3} strokeLinejoin="round" />
      </svg>
    ),
  },
];

export default function BottomNav() {
  const [location, navigate] = useLocation();
  const { playSound } = useAudio();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex justify-around items-center px-4 py-2"
      style={{
        background: "rgba(26,26,27,0.85)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        borderTop: "1px solid rgba(255,255,255,0.07)",
        height: "64px",
      }}
    >
      {NAV_ITEMS.map(item => {
        const active = location === item.path || location.startsWith(item.path);
        return (
          <button
            key={item.path}
            onClick={() => {
              if (!active) { playSound("navigate"); navigate(item.path); }
            }}
            className="flex flex-col items-center gap-1 px-6 py-1 rounded-xl transition-colors relative"
            style={{ color: active ? "hsl(158 60% 60%)" : "hsl(240 5% 50%)" }}
            data-testid={`nav-${item.label.toLowerCase()}`}
          >
            {active && (
              <motion.div
                layoutId="navIndicator"
                className="absolute inset-0 rounded-xl"
                style={{ background: "hsl(158 60% 60% / 0.08)" }}
                transition={{ type: "spring", stiffness: 400, damping: 40 }}
              />
            )}
            <span className="relative z-10">{item.icon(active)}</span>
            <span className="relative z-10 text-[10px] font-medium tracking-wide">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
