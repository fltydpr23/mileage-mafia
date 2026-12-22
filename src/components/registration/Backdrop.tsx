"use client";

import { useEffect, useRef } from "react";

type Particle = { a: number; r: number; s: number; z: number };

/**
 * Registration backdrop: true black + a slow cyberpunk vortex of particles
 * above a receding perspective grid floor. Kept dim and low-contrast behind
 * the form so typing stays comfortable. The glow tint follows `accentRgb`
 * (house color / Premier gold / Challengers teal as the runner types).
 *
 * Canvas 2D (no shaders) so it runs smoothly on every Android and iOS device.
 * Pauses when the tab is hidden; draws one still frame for reduced motion.
 */
export default function Backdrop({
  activeIndex = 0,
  accentRgb = [0.24, 0.76, 0.95],
}: {
  activeIndex?: number;
  /** Normalized 0..1 RGB tuple controlling the glow tint */
  accentRgb?: [number, number, number];
}) {
  void activeIndex;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef<[number, number, number]>(accentRgb);
  const currentRef = useRef<[number, number, number]>([...accentRgb]);

  useEffect(() => {
    targetRef.current = accentRgb;
  }, [accentRgb]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowEnd = (navigator.hardwareConcurrency || 4) <= 4;
    const dprCap = lowEnd ? 1 : 1.5;
    const COUNT = lowEnd ? 70 : 130;

    let w = 0;
    let h = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    const spawn = (anyRadius: boolean): Particle => ({
      a: Math.random() * Math.PI * 2,
      r: anyRadius ? 0.08 + Math.random() * 0.95 : 0.95 + Math.random() * 0.1,
      s: 0.6 + Math.random() * 0.8,
      z: Math.random(),
    });
    const particles: Particle[] = Array.from({ length: COUNT }, () => spawn(true));

    let raf = 0;
    let last = performance.now();
    let gridOffset = 0;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const cur = currentRef.current;
      const tgt = targetRef.current;
      cur[0] += (tgt[0] - cur[0]) * 0.04;
      cur[1] += (tgt[1] - cur[1]) * 0.04;
      cur[2] += (tgt[2] - cur[2]) * 0.04;
      const cr = Math.round(cur[0] * 255);
      const cg = Math.round(cur[1] * 255);
      const cb = Math.round(cur[2] * 255);
      const rgba = (a: number) => `rgba(${cr},${cg},${cb},${a})`;

      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const horizon = h * 0.6;
      const vortexY = h * 0.36;

      // Soft horizon / vortex-core glow
      const glow = ctx.createRadialGradient(cx, vortexY, 0, cx, vortexY, Math.max(w, h) * 0.55);
      glow.addColorStop(0, rgba(0.1));
      glow.addColorStop(0.45, rgba(0.035));
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Perspective grid floor
      gridOffset = (gridOffset + dt * 0.12) % 1;
      const floorH = h - horizon;
      ctx.lineWidth = 1;

      const rows = 14;
      for (let i = 0; i < rows; i++) {
        const t = (i + gridOffset) / rows;
        const y = horizon + floorH * t * t;
        ctx.strokeStyle = rgba(0.05 + 0.2 * t);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      const cols = 18;
      for (let i = -cols; i <= cols; i++) {
        const bx = cx + (i / cols) * w * 1.15;
        ctx.strokeStyle = rgba(0.06 + 0.1 * (1 - Math.abs(i) / cols));
        ctx.beginPath();
        ctx.moveTo(cx + (i / cols) * w * 0.03, horizon);
        ctx.lineTo(bx, h);
        ctx.stroke();
      }

      // Fade the grid into the black near the horizon
      const fade = ctx.createLinearGradient(0, horizon, 0, horizon + floorH * 0.3);
      fade.addColorStop(0, "rgba(0,0,0,1)");
      fade.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fade;
      ctx.fillRect(0, horizon, w, floorH * 0.3);

      // Vortex particles spiralling inward (flattened ellipse = tilted disc)
      const R = Math.min(w, h * 1.3) * 0.62;
      for (const p of particles) {
        if (!reduced) {
          const speed = (0.18 + 0.5 / (p.r + 0.25)) * p.s;
          p.a += speed * dt;
          p.r -= dt * 0.035 * p.s;
          if (p.r < 0.05) Object.assign(p, spawn(false));
        }
        const x = cx + Math.cos(p.a) * p.r * R;
        const y = vortexY + Math.sin(p.a) * p.r * R * 0.34;
        const edge = Math.min(1, (1 - p.r) * 5 + 0.15);
        const core = Math.min(1, p.r * 5);
        const alpha = 0.55 * edge * core * (0.4 + p.z * 0.6);
        const size = 0.6 + p.z * 1.5;
        ctx.fillStyle = rgba(alpha);
        ctx.fillRect(x, y, size, size);
      }

      // Black vignette keeps the centre calm for the form
      const vig = ctx.createRadialGradient(cx, h / 2, Math.min(w, h) * 0.25, cx, h / 2, Math.max(w, h) * 0.8);
      vig.addColorStop(0, "rgba(0,0,0,0.45)");
      vig.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    const loop = (now: number) => {
      if (document.visibilityState === "hidden") {
        last = now;
        raf = requestAnimationFrame(loop);
        return;
      }
      draw(now);
      if (!reduced) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="reg-backdrop" aria-hidden="true">
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
    </div>
  );
}
