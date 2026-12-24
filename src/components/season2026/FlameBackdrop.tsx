"use client";

import React, { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";

interface FlamePlume {
  /** Normalized horizontal origin [0..1] */
  x: number;
  /** Vertical drift speed (normalized height per second) */
  speed: number;
  /** Base radius factor relative to canvas width */
  radius: number;
  /** Current life [0..1] */
  life: number;
  /** Life decay rate */
  decay: number;
  /** Phase offset for organic harmonic sway */
  phase: number;
  /** Sway frequency */
  freq: number;
  /** Sway amplitude */
  amp: number;
  /** Heat temperature [0..1] (0 = crimson, 0.5 = amber-orange, 1 = white-gold core) */
  heat: number;
}

interface EmberSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  phase: number;
}

function createPlume(initial = false): FlamePlume {
  // Concentrate plumes behind the center & shoulders for a sculpted silhouette
  const u = (Math.random() + Math.random()) * 0.5;
  const x = 0.08 + u * 0.84;
  const centerWeight = 1 - Math.abs(x - 0.5) * 1.75;
  const heat = Math.max(0, Math.min(1, centerWeight * 0.65 + Math.random() * 0.45));

  return {
    x,
    speed: 0.34 + Math.random() * 0.36 + centerWeight * 0.14,
    radius: 0.095 + Math.random() * 0.1 + centerWeight * 0.045,
    life: initial ? Math.random() : 0,
    decay: 0.58 + Math.random() * 0.48,
    phase: Math.random() * Math.PI * 2,
    freq: 2.2 + Math.random() * 2.6,
    amp: 0.012 + Math.random() * 0.022,
    heat,
  };
}

function createSpark(initial = false): EmberSpark {
  const spread = (Math.random() - 0.5) * 0.78;
  return {
    x: 0.5 + spread,
    y: initial ? 0.35 + Math.random() * 0.65 : 0.96 + Math.random() * 0.08,
    vx: (Math.random() - 0.5) * 0.035,
    vy: -(0.14 + Math.random() * 0.24),
    life: initial ? Math.random() : 0,
    decay: 0.24 + Math.random() * 0.32,
    size: 0.9 + Math.random() * 1.8,
    phase: Math.random() * Math.PI * 2,
  };
}

function FlameCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let intensity = 0;
    let width = 1;
    let height = 1;

    // Pre-seed plumes and embers so frame 1 is already rich
    const PLUME_COUNT = 34;
    const SPARK_COUNT = 26;
    const plumes: FlamePlume[] = Array.from({ length: PLUME_COUNT }, () =>
      createPlume(true)
    );
    const sparks: EmberSpark[] = Array.from({ length: SPARK_COUNT }, () =>
      createSpark(true)
    );

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // Half-resolution backing store: silky bilinear softness with zero blur() cost
      const scale = Math.min(0.5, 360 / Math.max(1, rect.width));
      width = Math.max(120, Math.round(rect.width * scale));
      height = Math.max(180, Math.round(rect.height * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Smooth surge envelope on ignition, soft decay on extinguish
      const target = activeRef.current ? 1 : 0;
      const rate = activeRef.current ? 3.8 : 4.2;
      intensity += (target - intensity) * Math.min(1, dt * rate);

      ctx.clearRect(0, 0, width, height);

      if (intensity > 0.01) {
        // Brief overshoot flare during the first ~0.6s of ignition
        const surge = 1 + Math.sin(Math.min(1, elapsed * 2.1) * Math.PI) * 0.14 * intensity;

        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        // 1. Anchored base furnace glow
        const baseGrad = ctx.createRadialGradient(
          width * 0.5,
          height * 0.98,
          width * 0.04,
          width * 0.5,
          height * 0.94,
          width * 0.78 * surge
        );
        baseGrad.addColorStop(0, `rgba(255, 224, 150, ${0.42 * intensity})`);
        baseGrad.addColorStop(0.28, `rgba(255, 118, 28, ${0.34 * intensity})`);
        baseGrad.addColorStop(0.62, `rgba(194, 38, 12, ${0.18 * intensity})`);
        baseGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, width, height);

        // 2. Sculpted rising volumetric flame plumes
        for (let i = 0; i < plumes.length; i++) {
          const p = plumes[i];
          p.life += p.decay * dt;
          if (p.life >= 1) {
            plumes[i] = createPlume(false);
            continue;
          }

          const t = p.life; // 0 (bottom) -> 1 (dissipated)
          const env = Math.sin(Math.pow(t, 0.55) * Math.PI);
          const sway =
            Math.sin(elapsed * p.freq + p.phase) * p.amp * (0.4 + t * 1.4);
          const px = (p.x + sway) * width;
          const riseHeight = height * (0.62 + p.heat * 0.24) * surge;
          const py = height * 1.03 - t * riseHeight;

          // Taper radius inward as flame rises so it reads like a real tongue
          const rx = width * p.radius * (1 - t * 0.62) * surge;
          const ry = rx * (1.55 + t * 0.95);

          // Color temperature shifts from white-gold -> amber -> deep crimson
          const temp = Math.max(0, p.heat * (1 - t * 1.08));
          const r = 255;
          const g = Math.round(52 + temp * 185);
          const b = Math.round(10 + Math.pow(temp, 2.2) * 145);
          const alpha = env * (0.28 + p.heat * 0.14) * intensity;

          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, ry / Math.max(1, rx));
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`);
          grad.addColorStop(0.45, `rgba(${r}, ${Math.round(g * 0.65)}, ${Math.round(b * 0.3)}, ${alpha * 0.48})`);
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 3. Incandescent curling embers
        for (let i = 0; i < sparks.length; i++) {
          const s = sparks[i];
          s.life += s.decay * dt;
          if (s.life >= 1 || s.y < -0.05) {
            sparks[i] = createSpark(false);
            continue;
          }

          s.x += (s.vx + Math.sin(elapsed * 3.1 + s.phase) * 0.018) * dt;
          s.y += s.vy * dt * surge;
          s.vy *= 0.996;

          const env = Math.sin(s.life * Math.PI);
          const sx = s.x * width;
          const sy = s.y * height;
          const rad = Math.max(0.8, s.size * (1 - s.life * 0.45));

          const sGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad * 2.2);
          sGrad.addColorStop(0, `rgba(255, 245, 200, ${0.95 * env * intensity})`);
          sGrad.addColorStop(0.45, `rgba(255, 148, 38, ${0.65 * env * intensity})`);
          sGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = sGrad;
          ctx.beginPath();
          ctx.arc(sx, sy, rad * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none h-full w-full"
    />
  );
}

/**
 * Full-bleed cinema blackout + half-resolution additive canvas flame engine.
 * Designed for 60fps mobile performance (zero CSS blur filters).
 */
export default function FlameBackdrop({
  blackout,
  flames,
}: {
  blackout: boolean;
  flames: boolean;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Pure GPU-composited blackout scrim — slowly dims into cinema darkness */}
      <motion.div
        initial={false}
        animate={{ opacity: blackout ? 1 : 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 100% 75% at 50% 65%, rgba(28, 8, 4, 0.88) 0%, rgba(4, 2, 2, 0.97) 58%, rgba(0, 0, 0, 1) 100%)",
        }}
      />

      {/* Live volumetric flames (only mounted when active to keep zero idle overhead) */}
      {flames &&
        (reduceMotion ? (
          <div
            className="absolute inset-x-0 bottom-0 h-[70%]"
            style={{
              background:
                "radial-gradient(ellipse 75% 65% at 50% 96%, rgba(251, 146, 60, 0.42) 0%, rgba(220, 38, 38, 0.24) 45%, transparent 78%)",
            }}
          />
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-x-0 bottom-0 h-[88%]"
          >
            <FlameCanvas active={flames} />
          </motion.div>
        ))}
    </div>
  );
}
