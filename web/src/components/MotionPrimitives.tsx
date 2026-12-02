import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const EASE_STUDIO = [0.22, 1, 0.36, 1] as const;

export function AnimatedEntrance({
  children,
  delay = 0,
  duration = 0.32,
  distance = 8,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  distance?: number;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: distance }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : { duration, delay, ease: EASE_STUDIO }}
    >
      {children}
    </motion.div>
  );
}

/** Inline drawer expanded directly in page flow (zero floating overlays). */
export function InlineDrawer({
  open,
  children,
  className = "",
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={reduced ? { duration: 0 } : { duration: 0.18, ease: EASE_STUDIO }}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const WAVE_FRAMES = ["▁▂▃▄▅▃▂", "▂▃▄▅▆▄▂", "▃▄▆▅▃▂▁", "▂▅▆▄▃▂▃"];

/** Animated ASCII waveform indicator */
export function AsciiPulse({ className = "" }: { className?: string }) {
  const reduced = useReducedMotion();
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % WAVE_FRAMES.length), 360);
    return () => clearInterval(t);
  }, [reduced]);

  return (
    <span aria-hidden="true" className={`font-telemetry tracking-widest select-none ${className}`}>
      {WAVE_FRAMES[frame]}
    </span>
  );
}

/** Tabular ASCII capacity/progress meter */
export function AsciiBar({
  ratio,
  width = 10,
  className = "",
}: {
  ratio: number;
  width?: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(1, ratio));
  const filled = Math.round(clamped * width);
  const bar = "█".repeat(filled) + "░".repeat(Math.max(0, width - filled));
  return <span className={`font-telemetry select-none ${className}`}>[{bar}]</span>;
}

export function FlipCard3D({
  front,
  back,
  heightClass = "h-48",
}: {
  front: React.ReactNode;
  back: React.ReactNode;
  heightClass?: string;
}) {
  const [flipped, setFlipped] = useState(false);
  const reduced = useReducedMotion();
  return (
    <div
      onClick={() => setFlipped((f) => !f)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }}
      className={`perspective-900 w-full cursor-pointer select-none ${heightClass}`}
    >
      <motion.div
        className="relative w-full h-full preserve-3d"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.36, ease: EASE_STUDIO }}
      >
        <div className="absolute inset-0 backface-hidden">{front}</div>
        <div className="absolute inset-0 backface-hidden" style={{ transform: "rotateY(180deg)" }}>
          {back}
        </div>
      </motion.div>
    </div>
  );
}

export function QRMatrixSvg({ token, size = 96 }: { token: string; size?: number }) {
  const gridSize = 11;
  const cell = size / gridSize;
  const cells: Array<{ x: number; y: number }> = [];
  let hash = 2166136261;
  for (let i = 0; i < token.length; i++) {
    hash ^= token.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const isFinder = (r: number, c: number) =>
    (r < 3 && c < 3) || (r < 3 && c >= gridSize - 3) || (r >= gridSize - 3 && c < 3);
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (isFinder(r, c)) {
        const edge =
          r === 0 || r === 2 || c === 0 || c === 2 ||
          r === gridSize - 1 || r === gridSize - 3 ||
          c === gridSize - 1 || c === gridSize - 3 ||
          (r === 1 && c === 1) || (r === 1 && c === gridSize - 2) ||
          (r === gridSize - 2 && c === 1);
        if (edge) cells.push({ x: c * cell, y: r * cell });
      } else {
        const bit = ((hash >>> ((r * gridSize + c) % 28)) ^ (r * 7 + c * 13)) & 1;
        if (bit === 1) cells.push({ x: c * cell, y: r * cell });
      }
    }
  }
  return (
    <div className="bg-[#ffffff] p-2 rounded-lg inline-block border border-[#e5e5e7]">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {cells.map((pt, i) => (
          <rect
            key={i}
            x={pt.x}
            y={pt.y}
            width={cell - 0.6}
            height={cell - 0.6}
            rx={1}
            fill="#121214"
          />
        ))}
      </svg>
    </div>
  );
}
