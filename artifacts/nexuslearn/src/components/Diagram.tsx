import { motion } from "framer-motion";

type AtomDiagram = { type: "atom"; protons: number; neutrons: number; shells: number[]; label?: string };
type WaveDiagram = { type: "wave"; amplitude: number; wavelength: number; label?: string };
type ForcesDiagram = { type: "forces"; forces: { label: string; angle: number; magnitude: number; color?: string }[] };
type MoleculeDiagram = { type: "molecule"; atoms: { el: string; x: number; y: number }[]; bonds: [number, number, "single" | "double" | "triple"][] };

export type DiagramData = AtomDiagram | WaveDiagram | ForcesDiagram | MoleculeDiagram;

const COLOR_MAP: Record<string, string> = {
  purple: "hsl(270 80% 65%)",
  cyan: "hsl(191 85% 55%)",
  pink: "hsl(320 80% 65%)",
  amber: "hsl(38 90% 60%)",
  mint: "hsl(158 60% 55%)",
  coral: "hsl(15 85% 65%)",
};

export default function Diagram({ data }: { data: DiagramData | null | undefined }) {
  if (!data) return null;
  return (
    <div className="rounded-2xl p-4 mb-5 flex justify-center"
      style={{
        background: "rgba(168,85,247,0.05)",
        border: "1px solid rgba(168,85,247,0.15)",
      }}
    >
      {data.type === "atom" && <AtomDiag d={data} />}
      {data.type === "wave" && <WaveDiag d={data} />}
      {data.type === "forces" && <ForcesDiag d={data} />}
      {data.type === "molecule" && <MoleculeDiag d={data} />}
    </div>
  );
}

function AtomDiag({ d }: { d: AtomDiagram }) {
  const cx = 100, cy = 80;
  const shells = d.shells.slice(0, 4);
  return (
    <svg width="200" height="160" viewBox="0 0 200 160">
      <defs>
        <radialGradient id="nucleusGrad">
          <stop offset="0%" stopColor="hsl(38 90% 70%)" />
          <stop offset="100%" stopColor="hsl(15 85% 55%)" />
        </radialGradient>
      </defs>

      {/* Nucleus */}
      <motion.circle
        cx={cx} cy={cy} r={11}
        fill="url(#nucleusGrad)"
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        style={{ transformOrigin: `${cx}px ${cy}px` }}
      />
      <text x={cx} y={cy + 3.5} textAnchor="middle" fill="white" fontSize="10" fontWeight="bold">{d.label ?? `${d.protons}p`}</text>

      {/* Shells with electrons */}
      {shells.map((electronCount, shellIdx) => {
        const r = 22 + shellIdx * 16;
        return (
          <g key={shellIdx}>
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="hsl(191 85% 55%)" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="2 3" />
            {Array.from({ length: electronCount }).map((_, i) => {
              const startAngle = (360 / electronCount) * i;
              return (
                <motion.circle
                  key={i}
                  r="3"
                  fill="hsl(191 85% 55%)"
                  filter="drop-shadow(0 0 3px hsl(191 85% 55%))"
                  animate={{
                    cx: [cx + r, cx, cx - r, cx, cx + r],
                    cy: [cy, cy - r, cy, cy + r, cy],
                  }}
                  transition={{
                    duration: 4 + shellIdx * 1.5,
                    repeat: Infinity,
                    ease: "linear",
                    delay: -((shellIdx * 0.5) + (i * (4 + shellIdx * 1.5) / electronCount)),
                  }}
                  style={{
                    transformOrigin: `${cx}px ${cy}px`,
                    transform: `rotate(${startAngle}deg)`,
                  }}
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

function WaveDiag({ d }: { d: WaveDiagram }) {
  const w = 220, h = 100;
  const amp = (d.amplitude ?? 0.6) * 30;
  const wavelength = (d.wavelength ?? 0.6) * 80;
  const points = Array.from({ length: 60 }).map((_, i) => {
    const x = (i / 60) * w;
    return { x, base: i };
  });

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {/* Axis line */}
      <line x1="0" y1={h / 2} x2={w} y2={h / 2} stroke="hsl(240 5% 35%)" strokeWidth="0.5" strokeDasharray="2 3" />

      <motion.g animate={{ x: [0, -wavelength] }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}>
        <path
          d={`M 0 ${h / 2} ` + Array.from({ length: 80 }).map((_, i) => {
            const x = (i / 60) * w;
            const y = h / 2 - Math.sin((x / wavelength) * Math.PI * 2) * amp;
            return `L ${x} ${y}`;
          }).join(" ")}
          fill="none" stroke="hsl(191 85% 55%)" strokeWidth="2.5" strokeLinecap="round"
          filter="drop-shadow(0 0 4px hsl(191 85% 55%))"
        />
      </motion.g>

      {d.label && <text x={w / 2} y={h - 10} textAnchor="middle" fill="hsl(240 5% 55%)" fontSize="10">{d.label}</text>}
    </svg>
  );
}

function ForcesDiag({ d }: { d: ForcesDiagram }) {
  const cx = 100, cy = 80;
  return (
    <svg width="200" height="160" viewBox="0 0 200 160">
      {/* Object */}
      <rect x={cx - 14} y={cy - 14} width="28" height="28" rx="4" fill="rgba(168,85,247,0.25)" stroke="hsl(270 80% 70%)" strokeWidth="1.5" />

      {d.forces.map((f, i) => {
        const angleRad = (f.angle * Math.PI) / 180;
        const len = 30 + (f.magnitude ?? 0.5) * 30;
        const ex = cx + Math.cos(angleRad) * len;
        const ey = cy + Math.sin(angleRad) * len;
        const color = COLOR_MAP[f.color ?? "amber"] ?? COLOR_MAP.amber;
        // Arrowhead
        const arrowSize = 6;
        const a1 = angleRad + Math.PI - 0.5;
        const a2 = angleRad + Math.PI + 0.5;
        const ax1 = ex + Math.cos(a1) * arrowSize;
        const ay1 = ey + Math.sin(a1) * arrowSize;
        const ax2 = ex + Math.cos(a2) * arrowSize;
        const ay2 = ey + Math.sin(a2) * arrowSize;
        return (
          <motion.g
            key={i}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.15, duration: 0.4 }}
          >
            <line x1={cx} y1={cy} x2={ex} y2={ey} stroke={color} strokeWidth="2.5" strokeLinecap="round" />
            <polygon points={`${ex},${ey} ${ax1},${ay1} ${ax2},${ay2}`} fill={color} />
            <text x={ex + Math.cos(angleRad) * 14} y={ey + Math.sin(angleRad) * 14 + 3}
              textAnchor="middle" fontSize="9" fill={color} fontWeight="600">{f.label}</text>
          </motion.g>
        );
      })}
    </svg>
  );
}

function MoleculeDiag({ d }: { d: MoleculeDiagram }) {
  const w = 220, h = 160;
  // normalize coords (0-100) to viewBox
  const px = (x: number) => (x / 100) * w;
  const py = (y: number) => (y / 100) * h;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {/* Bonds */}
      {d.bonds.map(([a, b, type], i) => {
        const A = d.atoms[a], B = d.atoms[b];
        if (!A || !B) return null;
        const x1 = px(A.x), y1 = py(A.y), x2 = px(B.x), y2 = py(B.y);
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        const ox = (-dy / len) * 3;
        const oy = (dx / len) * 3;

        const lines = type === "double" ? 2 : type === "triple" ? 3 : 1;
        return (
          <g key={i}>
            {Array.from({ length: lines }).map((_, k) => {
              const off = (k - (lines - 1) / 2) * 2;
              return <line key={k} x1={x1 + ox * off / 1.5} y1={y1 + oy * off / 1.5} x2={x2 + ox * off / 1.5} y2={y2 + oy * off / 1.5}
                stroke="hsl(220 14% 70%)" strokeWidth="1.5" />;
            })}
          </g>
        );
      })}
      {/* Atoms */}
      {d.atoms.map((a, i) => (
        <motion.g key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.1 }}>
          <circle cx={px(a.x)} cy={py(a.y)} r="14" fill={atomColor(a.el)} stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
          <text x={px(a.x)} y={py(a.y) + 4} textAnchor="middle" fontSize="11" fontWeight="bold" fill="white">{a.el}</text>
        </motion.g>
      ))}
    </svg>
  );
}

function atomColor(el: string): string {
  const k = el.trim().toUpperCase();
  if (k === "H") return "hsl(220 14% 65%)";
  if (k === "O") return "hsl(0 72% 58%)";
  if (k === "N") return "hsl(220 70% 60%)";
  if (k === "C") return "hsl(240 8% 30%)";
  if (k === "CL") return "hsl(120 60% 50%)";
  if (k === "NA") return "hsl(270 80% 65%)";
  if (k === "S") return "hsl(38 90% 55%)";
  return "hsl(191 85% 55%)";
}
