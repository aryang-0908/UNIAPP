import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

/**
 * Translated directly from Figma TextStagger (5:10 & 5:54):
 * WORD grouping, LEFT_RIGHT order, cubic-bezier(0, 0, 0.58, 1), blur + bottom rise.
 */
export function TextStagger({
  text,
  className = '',
  staggerSec = 0.125,
  durationSec = 0.35,
  distance = 12,
  withBlur = false,
}: {
  text: string;
  className?: string;
  staggerSec?: number;
  durationSec?: number;
  distance?: number;
  withBlur?: boolean;
}) {
  const reduced = useReducedMotion();
  const words = text.split(' ');

  return (
    <span className={`inline-flex flex-wrap items-baseline ${className}`}>
      {words.map((word, idx) => (
        <motion.span
          key={`${idx}-${word}`}
          className="inline-block mr-[0.26em] last:mr-0"
          initial={
            reduced
              ? { opacity: 1 }
              : { opacity: 0, y: distance, filter: withBlur ? 'blur(6px)' : 'blur(0px)' }
          }
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={
            reduced
              ? { duration: 0 }
              : {
                  duration: durationSec,
                  delay: idx * staggerSec,
                  ease: [0, 0, 0.58, 1],
                }
          }
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

/**
 * Translated from Figma manual keyframes (AuthCard 5:21, QuickAccessTile 5:78..5:102, PulseCard 5:113..5:118).
 */
export function AnimatedEntrance({
  children,
  delay = 0,
  duration = 0.36,
  distance = 18,
  className = '',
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
      transition={reduced ? { duration: 0 } : { duration, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Translated from Figma 3D keyframe tracks:
 * - mode="sway": VerifiedEduPreviewCard (5:14) rotateX 8deg->2deg, rotateY -12deg->10deg
 * - mode="settle": NextClassHeroCard (5:61) spring settle rotateX 14deg->2deg, rotateY -14deg->-3deg
 */
export function Floating3DCard({
  children,
  mode = 'settle',
  className = '',
}: {
  children: React.ReactNode;
  mode?: 'sway' | 'settle';
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <div className={`perspective-950 ${className}`}>
      <motion.div
        className="preserve-3d"
        initial={
          reduced
            ? { rotateX: 0, rotateY: 0 }
            : mode === 'sway'
              ? { rotateX: 6, rotateY: -8 }
              : { rotateX: 12, rotateY: -10, opacity: 0, scale: 0.96 }
        }
        animate={
          reduced
            ? { rotateX: 0, rotateY: 0, opacity: 1, scale: 1 }
            : mode === 'sway'
              ? { rotateX: [6, 2, 6], rotateY: [-8, 8, -8] }
              : { rotateX: 2, rotateY: -3, opacity: 1, scale: 1 }
        }
        whileHover={reduced ? undefined : { rotateX: 0, rotateY: 0, scale: 1.01 }}
        transition={
          mode === 'sway'
            ? { duration: 3.2, ease: 'easeInOut', repeat: Infinity }
            : { type: 'spring', stiffness: 120, damping: 16 }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Translated from Figma FlipPassPivot3D (5:156):
 * 2-sided 3D flip with perspective-900, rotateY 0 <-> 180deg, backface-hidden.
 */
export function FlipCard3D({
  front,
  back,
  heightClass = 'h-52',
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
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setFlipped((f) => !f);
        }
      }}
      className={`perspective-900 w-full cursor-pointer select-none ${heightClass}`}
    >
      <motion.div
        className="relative w-full h-full preserve-3d"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={
          reduced
            ? { duration: 0 }
            : { type: 'spring', stiffness: 170, damping: 20 }
        }
      >
        <div className="absolute inset-0 backface-hidden">{front}</div>
        <div
          className="absolute inset-0 backface-hidden"
          style={{ transform: 'rotateY(180deg)' }}
        >
          {back}
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Deterministic crisp SVG QR matrix for Event Tickets & Digital Gym / Student Passes.
 */
export function QRMatrixSvg({ token, size = 112 }: { token: string; size?: number }) {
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
          r === 0 ||
          r === 2 ||
          c === 0 ||
          c === 2 ||
          r === gridSize - 1 ||
          r === gridSize - 3 ||
          c === gridSize - 1 ||
          c === gridSize - 3 ||
          (r === 1 && c === 1) ||
          (r === 1 && c === gridSize - 2) ||
          (r === gridSize - 2 && c === 1);
        if (edge) cells.push({ x: c * cell, y: r * cell });
      } else {
        const bit = ((hash >>> ((r * gridSize + c) % 28)) ^ (r * 7 + c * 13)) & 1;
        if (bit === 1) cells.push({ x: c * cell, y: r * cell });
      }
    }
  }

  return (
    <div className="bg-white p-2 rounded-xl inline-block shadow-sm">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {cells.map((pt, i) => (
          <rect
            key={i}
            x={pt.x}
            y={pt.y}
            width={cell - 0.6}
            height={cell - 0.6}
            rx={1.5}
            fill="#0F172A"
          />
        ))}
      </svg>
    </div>
  );
}
