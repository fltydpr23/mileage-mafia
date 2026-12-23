"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens, springs } from "@/lib/motion-tokens";
import { getTimeLeft } from "@/lib/registration";
import { wrappedFontVariables } from "@/components/season2026/wrappedFonts";

const VERTEX_SHADER = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

/**
 * Scoped Liquid Chrome Silk fragment shader for the 2026 Wrapped half of the split portal.
 * Warm champagne-gold & electric cobalt caustic swells over deep obsidian.
 */
const LIQUID_PORTAL_FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float uTime;
uniform vec2 uResolution;
uniform float uBoost;

float waveHeight(vec2 p, float t) {
  vec2 q = vec2(
    sin(p.x * 1.30 + t * 0.28 + cos(p.y * 1.10 - t * 0.22)),
    cos(p.y * 1.40 - t * 0.25 + sin(p.x * 1.20 + t * 0.19))
  );
  vec2 r = vec2(
    sin(p.x * 2.00 - q.y * 1.40 + t * 0.35),
    cos(p.y * 1.95 + q.x * 1.40 - t * 0.31)
  );
  float h = sin(p.x * 1.55 + r.x * 1.30) * cos(p.y * 1.45 + r.y * 1.30);
  h += 0.38 * sin((p.x + p.y) * 2.5 - r.y * 1.05 + t * 0.42);
  return h;
}

void main() {
  vec2 uv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 2.25;

  float eps = 0.02;
  float h0 = waveHeight(p, uTime);
  float hx = waveHeight(p + vec2(eps, 0.0), uTime);
  float hy = waveHeight(p + vec2(0.0, eps), uTime);

  vec3 normal = normalize(vec3(-(hx - h0) / eps * 0.40, -(hy - h0) / eps * 0.40, 1.0));
  vec3 viewDir = normalize(vec3(-p * 0.20, 1.0));

  vec3 lightGold = normalize(vec3(-0.48, 0.62, 0.62));
  vec3 lightBlue = normalize(vec3(0.68, -0.45, 0.58));

  float specGold = pow(max(dot(normal, normalize(lightGold + viewDir)), 0.0), 42.0);
  float specTight = pow(max(dot(normal, normalize(lightGold + viewDir)), 0.0), 130.0);
  float specBlue = pow(max(dot(normal, normalize(lightBlue + viewDir)), 0.0), 28.0);
  float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.2);

  vec3 gold = vec3(0.96, 0.82, 0.44);
  vec3 cobalt = vec3(0.22, 0.56, 0.98);
  float intensity = mix(0.85, 1.25, uBoost);

  float bloom = smoothstep(1.35, 0.05, length((uv - vec2(0.48, 0.52)) * vec2(1.0, 0.95)));
  vec3 col = vec3(0.012, 0.015, 0.024) + cobalt * (0.08 * bloom) + gold * (0.05 * bloom);

  float swell = smoothstep(-0.85, 0.95, h0);
  col += mix(cobalt, gold, 0.55) * swell * 0.14 * intensity;
  col += gold * specGold * 0.34 * intensity;
  col += vec3(1.0, 0.97, 0.88) * specTight * 0.38 * intensity;
  col += cobalt * specBlue * 0.44 * intensity;
  col += mix(cobalt, gold, 0.45) * fresnel * 0.26 * intensity;

  float vig = smoothstep(1.55, 0.20, length((uv - 0.5) * vec2(1.08, 1.12)));
  col *= mix(0.42, 1.0, vig);

  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function WrappedLiquidHalfCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boostTargetRef = useRef(0);
  const boostCurRef = useRef(0);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    boostTargetRef.current = active ? 1 : 0;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const gl =
      (canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      }) as WebGLRenderingContext | null) ||
      (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);

    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, LIQUID_PORTAL_FRAG);
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
      setFallback(true);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setFallback(true);
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPosition = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(program, "uTime");
    const uResolution = gl.getUniformLocation(program, "uResolution");
    const uBoost = gl.getUniformLocation(program, "uBoost");

    const lowEnd = (navigator.hardwareConcurrency || 4) <= 4;
    const maxDpr = lowEnd ? 0.95 : 1.25;

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(parent);

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    let raf = 0;
    const startMs = performance.now();

    const render = (now: number) => {
      if (document.visibilityState === "hidden") {
        raf = requestAnimationFrame(render);
        return;
      }
      const elapsed = reduced ? 2.8 : (now - startMs) * 0.001;
      boostCurRef.current +=
        (boostTargetRef.current - boostCurRef.current) * 0.08;

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uBoost, boostCurRef.current);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reduced) raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_40%_35%,rgba(245,215,122,0.16),rgba(37,99,235,0.12)_48%,#04060b_85%)]"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

type VortexParticle = { a: number; r: number; s: number; z: number };

function RegistrationVortexHalfCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boostTargetRef = useRef(0);
  const boostCurRef = useRef(0);

  useEffect(() => {
    boostTargetRef.current = active ? 1 : 0;
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    const parent = canvas?.parentElement;
    if (!canvas || !ctx || !parent) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const lowEnd = (navigator.hardwareConcurrency || 4) <= 4;
    const dprCap = lowEnd ? 1 : 1.35;
    const COUNT = lowEnd ? 56 : 96;

    let w = 1;
    let h = 1;

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(parent);

    const spawn = (anyRadius: boolean): VortexParticle => ({
      a: Math.random() * Math.PI * 2,
      r: anyRadius ? 0.08 + Math.random() * 0.92 : 0.95 + Math.random() * 0.08,
      s: 0.65 + Math.random() * 0.8,
      z: Math.random(),
    });
    const particles = Array.from({ length: COUNT }, () => spawn(true));

    let raf = 0;
    let last = performance.now();
    let gridOffset = 0;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      boostCurRef.current +=
        (boostTargetRef.current - boostCurRef.current) * 0.08;
      const boost = boostCurRef.current;

      ctx.fillStyle = "#020306";
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const horizon = h * 0.54;
      const vortexY = h * 0.36;
      const rgba = (a: number) =>
        `rgba(34,211,238,${(a * (1 + boost * 0.35)).toFixed(3)})`;

      const glow = ctx.createRadialGradient(
        cx,
        vortexY,
        0,
        cx,
        vortexY,
        Math.max(w, h) * 0.62
      );
      glow.addColorStop(0, rgba(0.13));
      glow.addColorStop(0.5, rgba(0.04));
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      gridOffset = (gridOffset + dt * (0.14 + boost * 0.08)) % 1;
      const floorH = Math.max(1, h - horizon);
      ctx.lineWidth = 1;

      const rows = 11;
      for (let i = 0; i < rows; i++) {
        const t = (i + gridOffset) / rows;
        const y = horizon + floorH * t * t;
        ctx.strokeStyle = rgba(0.05 + 0.22 * t);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const cols = 12;
      for (let i = -cols; i <= cols; i++) {
        const bx = cx + (i / cols) * w * 1.2;
        ctx.strokeStyle = rgba(0.06 + 0.11 * (1 - Math.abs(i) / cols));
        ctx.beginPath();
        ctx.moveTo(cx + (i / cols) * w * 0.04, horizon);
        ctx.lineTo(bx, h);
        ctx.stroke();
      }

      const fade = ctx.createLinearGradient(
        0,
        horizon,
        0,
        horizon + floorH * 0.32
      );
      fade.addColorStop(0, "#020306");
      fade.addColorStop(1, "rgba(2,3,6,0)");
      ctx.fillStyle = fade;
      ctx.fillRect(0, horizon, w, floorH * 0.32);

      const R = Math.min(w, h * 1.25) * 0.64;
      for (const p of particles) {
        if (!reduced) {
          const speed = (0.2 + 0.52 / (p.r + 0.25)) * p.s * (1 + boost * 0.25);
          p.a += speed * dt;
          p.r -= dt * 0.038 * p.s;
          if (p.r < 0.05) Object.assign(p, spawn(false));
        }
        const x = cx + Math.cos(p.a) * p.r * R;
        const y = vortexY + Math.sin(p.a) * p.r * R * 0.36;
        const edge = Math.min(1, (1 - p.r) * 5 + 0.15);
        const core = Math.min(1, p.r * 5);
        const alpha = 0.62 * edge * core * (0.4 + p.z * 0.6);
        const size = 0.7 + p.z * 1.6;
        ctx.fillStyle = rgba(alpha);
        ctx.fillRect(x, y, size, size);
      }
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
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

/**
 * Option 2 — Split-Screen Dual World Entry Portal (/welcome):
 * - Top (mobile) / Left (desktop): 2026 Season Wrapped (Liquid Chrome Gold & Cobalt)
 * - Center Horizon Seam: Dual-lit laser line + machined MILEAGE MAFIA crest
 * - Bottom (mobile) / Right (desktop): 2027 Registration (OLED Black Cyberpunk Vortex & Grid)
 */
export default function WelcomeSplitPortal({
  serverNow,
}: {
  serverNow: number;
}) {
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [hoveredSide, setHoveredSide] = useState<"2026" | "2027" | null>(null);
  const [nowMs, setNowMs] = useState(serverNow);

  useEffect(() => {
    setMounted(true);
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const left = getTimeLeft(nowMs);
  const deadlineBadge =
    left.days > 0
      ? `Closes 15 Jan · ${left.days}d ${left.hours}h left`
      : left.hours > 0
      ? `Closes today · ${left.hours}h ${left.minutes}m left`
      : "Closes 15 Jan";

  const wrappedGrow =
    hoveredSide === "2026"
      ? "lg:flex-[1.14]"
      : hoveredSide === "2027"
      ? "lg:flex-[0.86]"
      : "lg:flex-1";

  const regGrow =
    hoveredSide === "2027"
      ? "lg:flex-[1.14]"
      : hoveredSide === "2026"
      ? "lg:flex-[0.86]"
      : "lg:flex-1";

  return (
    <div
      className={`mm-wrapped-root fixed inset-0 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#030407] text-white select-none lg:flex-row ${wrappedFontVariables}`}
    >
      {/* ── PORTAL 1: 2026 SEASON WRAPPED (TOP ON MOBILE / LEFT ON DESKTOP) ── */}
      <Link
        href="/2026"
        onPointerEnter={() => setHoveredSide("2026")}
        onPointerLeave={() => setHoveredSide(null)}
        onFocus={() => setHoveredSide("2026")}
        onBlur={() => setHoveredSide(null)}
        style={{
          paddingTop: "max(18px, env(safe-area-inset-top))",
        }}
        className={`group relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-6 pb-8 pt-6 text-center transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none lg:px-12 lg:py-12 ${wrappedGrow}`}
      >
        <WrappedLiquidHalfCanvas active={hoveredSide === "2026"} />

        {/* Readability vignette toward center seam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(85%_80%_at_50%_50%,rgba(4,6,11,0.18)_0%,rgba(3,4,7,0.72)_100%)]"
        />

        <motion.div
          initial={
            mounted && !reduceMotion ? { opacity: 0, y: 14 } : { opacity: 1, y: 0 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: motionTokens.duration.slow,
            ease: motionTokens.easing.smooth,
          }}
          className="relative z-10 flex max-w-sm flex-col items-center"
        >
          <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.26em] text-[#f5d77a] uppercase">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#f5d77a] shadow-[0_0_10px_rgba(245,215,122,0.9)]"
            />
            <span>Season 02 · Look Back</span>
          </div>

          <h2 className="mm-wrapped-serif mt-2.5 text-5xl leading-[0.94] text-white drop-shadow-[0_10px_28px_rgba(0,0,0,0.75)] sm:text-6xl lg:text-7xl">
            2026 <span className="italic text-[#fef3c7]">Wrapped.</span>
          </h2>

          <p className="mt-2.5 max-w-[29ch] text-xs leading-relaxed text-white/70 sm:text-sm">
            The podium, Hall of Fame, fine jar, and how all 52 weeks unfolded.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 border-b border-[#f5d77a]/45 pb-1 font-mono text-[11px] font-bold tracking-[0.2em] text-[#fde68a] uppercase transition-[border-color,color,transform] duration-200 group-hover:border-[#fde68a] group-hover:text-white group-active:scale-[0.96]">
            <span>Dive into Wrapped</span>
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </div>
        </motion.div>
      </Link>

      {/* ── CENTER HORIZON SEAM + MACHINED "MILEAGE MAFIA" CREST ── */}
      <div
        aria-hidden="true"
        className="relative z-30 flex shrink-0 items-center justify-center"
      >
        {/* Horizontal Laser Seam (Mobile / Tablet) */}
        <div
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(245,215,122,0.55) 28%, rgba(255,255,255,0.85) 50%, rgba(34,211,238,0.6) 72%, transparent 100%)",
          }}
          className="h-[1px] w-full lg:hidden"
        />

        {/* Vertical Laser Seam (Desktop) */}
        <div
          style={{
            background:
              "linear-gradient(180deg, transparent 0%, rgba(245,215,122,0.55) 28%, rgba(255,255,255,0.85) 50%, rgba(34,211,238,0.6) 72%, transparent 100%)",
          }}
          className="hidden h-full w-[1px] lg:block"
        />

        {/* Center Machined Monolith Crest */}
        <motion.div
          initial={
            mounted && !reduceMotion
              ? { opacity: 0, scale: 0.92 }
              : { opacity: 1, scale: 1 }
          }
          animate={{ opacity: 1, scale: 1 }}
          transition={springs.snappy}
          style={{
            background:
              "linear-gradient(145deg, rgba(255,255,255,0.34) 0%, rgba(245,215,122,0.32) 32%, rgba(12,15,22,0.95) 62%, rgba(34,211,238,0.38) 100%)",
            boxShadow:
              "0 14px 38px -6px rgba(0, 0, 0, 0.95), 0 0 28px -8px rgba(34, 211, 238, 0.25)",
          }}
          className="pointer-events-none absolute rounded-full p-[1px]"
        >
          <div className="flex items-center gap-2.5 rounded-full bg-[#06080d]/95 px-4 py-1.5 backdrop-blur-xl sm:px-5 sm:py-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f5d77a]" />
            <span className="font-mono text-[10.5px] font-black tracking-[0.28em] whitespace-nowrap text-white uppercase sm:text-xs">
              Mileage Mafia
            </span>
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
          </div>
        </motion.div>
      </div>

      {/* ── PORTAL 2: 2027 REGISTRATION (BOTTOM ON MOBILE / RIGHT ON DESKTOP) ── */}
      <Link
        href="/registrations-2027"
        onPointerEnter={() => setHoveredSide("2027")}
        onPointerLeave={() => setHoveredSide(null)}
        onFocus={() => setHoveredSide("2027")}
        onBlur={() => setHoveredSide(null)}
        style={{
          paddingBottom: "max(20px, env(safe-area-inset-bottom))",
        }}
        className={`group relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-6 pt-8 pb-6 text-center transition-[flex-grow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none lg:px-12 lg:py-12 ${regGrow}`}
      >
        <RegistrationVortexHalfCanvas active={hoveredSide === "2027"} />

        {/* Subtle center legibility scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(75%_75%_at_50%_50%,rgba(2,3,6,0.42)_0%,rgba(2,3,6,0.72)_100%)]"
        />

        <motion.div
          initial={
            mounted && !reduceMotion ? { opacity: 0, y: 14 } : { opacity: 1, y: 0 }
          }
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: motionTokens.duration.slow,
            delay: 0.08,
            ease: motionTokens.easing.smooth,
          }}
          className="relative z-10 flex max-w-sm flex-col items-center"
        >
          <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold tracking-[0.22em] text-cyan-300 uppercase tabular-nums">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.95)]"
            />
            <span>{deadlineBadge}</span>
          </div>

          <h2 className="mm-wrapped-serif mt-2.5 text-5xl leading-[0.94] text-white drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)] sm:text-6xl lg:text-7xl">
            2027 <span className="italic text-cyan-200">Registration.</span>
          </h2>

          <p className="mt-2.5 max-w-[30ch] text-xs leading-relaxed text-white/65 sm:text-sm">
            Set your annual distance target and lock in your spot on the Season 3
            starting grid.
          </p>

          <div className="mt-5 inline-flex items-center gap-2 border-b border-cyan-400/45 pb-1 font-mono text-[11px] font-bold tracking-[0.2em] text-cyan-300 uppercase transition-[border-color,color,transform] duration-200 group-hover:border-cyan-200 group-hover:text-white group-active:scale-[0.96]">
            <span>Register for 2027</span>
            <span
              aria-hidden="true"
              className="transition-transform duration-200 group-hover:translate-x-1"
            >
              →
            </span>
          </div>
        </motion.div>
      </Link>
    </div>
  );
}
