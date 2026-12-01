import { useEffect, useRef } from "react";
import { useTheme } from "./ThemeProvider";

const GLYPHS = " .·:+|abc123";

/**
 * Calm, performance-safe ASCII glyph wave backdrop inspired by unslop/references/effects.md:
 * - Draws campus glyph sprites once onto an offscreen atlas
 * - Animates at 8 fps (125ms) with capped DPR <= 2
 * - Pauses automatically when hidden or when prefers-reduced-motion is active
 */
export function AsciiBackgroundCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cell = 16;
    const fps = 8;
    const glyphColor =
      theme === "dark" ? "rgba(239, 233, 222, 0.095)" : "rgba(31, 27, 22, 0.085)";
    const accentColor =
      theme === "dark" ? "rgba(76, 195, 138, 0.16)" : "rgba(15, 118, 110, 0.13)";

    let cols = 0;
    let rows = 0;
    let dpr = 1;

    // Pre-bake base + accent glyph atlases once
    const bakeAtlas = (color: string) => {
      const off = document.createElement("canvas");
      off.width = cell * GLYPHS.length;
      off.height = cell;
      const pen = off.getContext("2d");
      if (!pen) return off;
      pen.font = `400 11px "JetBrains Mono", monospace`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillStyle = color;
      [...GLYPHS].forEach((ch, idx) => {
        if (ch !== " ") pen.fillText(ch, idx * cell + cell / 2, cell / 2);
      });
      return off;
    };

    const baseAtlas = bakeAtlas(glyphColor);
    const accentAtlas = bakeAtlas(accentColor);

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / cell);
      rows = Math.ceil(h / cell);
    };

    resize();
    window.addEventListener("resize", resize);

    const draw = (step: number) => {
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
      const t = step * 0.16;

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          // Gentle diagonal academic schedule drift wave
          const wave =
            Math.sin(x * 0.14 + y * 0.08 - t) * 0.5 +
            Math.cos(x * 0.07 - y * 0.13 + t * 0.65) * 0.5;
          const norm = (wave + 1) * 0.5;

          if (norm < 0.32) continue;

          // Subtle sparse highlight on wave peaks
          const pick = Math.min(
            GLYPHS.length - 1,
            Math.max(1, Math.floor(((norm - 0.32) / 0.68) * (GLYPHS.length - 1)))
          );
          const atlas = norm > 0.86 ? accentAtlas : baseAtlas;
          ctx.drawImage(atlas, pick * cell, 0, cell, cell, x * cell, y * cell, cell, cell);
        }
      }
    };

    if (reducedMotion) {
      draw(0);
      return () => window.removeEventListener("resize", resize);
    }

    let frame = 0;
    let last = 0;
    let step = 0;
    let visible = true;

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(canvas);

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible || document.hidden || now - last < 1000 / fps) return;
      last = now;
      draw(step++);
    };

    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
}
