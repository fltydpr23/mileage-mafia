"use client";

import React, { useEffect, useRef, useState } from "react";
import type { LeagueTier } from "@/lib/league2027";

const VERT_SRC = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

// Domain-warped FBM flow-field fragment shader (desktop-only showpiece, low-alpha atmospheric ribbons)
const FRAG_SRC = `
precision mediump float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform vec3 uAccent;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  vec2 ptr = vec2((uPointer.x - 0.5) * aspect, uPointer.y - 0.5);

  float distPtr = length(p - ptr);
  vec2 pull = (ptr - p) * exp(-distPtr * 2.6) * 0.14;

  float t = uTime * 0.055;
  vec2 q = vec2(
    fbm(p * 1.6 + pull + vec2(0.0, t)),
    fbm(p * 1.6 + pull + vec2(5.2, -t * 0.8))
  );
  vec2 r = vec2(
    fbm(p * 2.1 + 2.4 * q + vec2(1.7, t * 0.7)),
    fbm(p * 2.1 + 2.4 * q + vec2(8.3, -t * 0.6))
  );

  float f = fbm(p * 1.8 + 2.2 * r);
  float ribbon = smoothstep(0.42, 0.88, f);

  // Fade softly toward lower viewport so table rows retain maximum contrast
  float verticalMask = smoothstep(0.05, 0.85, uv.y) * smoothstep(1.08, 0.35, length(p) * 0.95);
  float pointerGlow = exp(-distPtr * 3.4) * 0.08;

  vec3 col = uAccent * (ribbon * 0.135 * verticalMask + pointerGlow);
  gl_FragColor = vec4(col, 1.0);
}
`;

const GOLD_RGB: [number, number, number] = [0.831, 0.686, 0.216]; // #d4af37
const TEAL_RGB: [number, number, number] = [0.176, 0.831, 0.749]; // #2dd4bf

export default function LeaderboardBackdrop({
  activeDivision,
}: {
  activeDivision: LeagueTier;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetAccentRef = useRef<[number, number, number]>(
    activeDivision === "LEAGUE_1" ? GOLD_RGB : TEAL_RGB
  );
  const [enableDesktopWebGL, setEnableDesktopWebGL] = useState(false);

  useEffect(() => {
    targetAccentRef.current = activeDivision === "LEAGUE_1" ? GOLD_RGB : TEAL_RGB;
  }, [activeDivision]);

  useEffect(() => {
    const mqDesktop = window.matchMedia("(min-width: 1024px) and (pointer: fine)");
    const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    const evaluate = () => {
      setEnableDesktopWebGL(mqDesktop.matches && !mqReduce.matches);
    };
    evaluate();

    mqDesktop.addEventListener("change", evaluate);
    mqReduce.addEventListener("change", evaluate);
    return () => {
      mqDesktop.removeEventListener("change", evaluate);
      mqReduce.removeEventListener("change", evaluate);
    };
  }, []);

  useEffect(() => {
    if (!enableDesktopWebGL) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return;
    }

    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(prog, "aPosition");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, "uTime");
    const uResolution = gl.getUniformLocation(prog, "uResolution");
    const uPointer = gl.getUniformLocation(prog, "uPointer");
    const uAccent = gl.getUniformLocation(prog, "uAccent");

    let width = 1;
    let height = 1;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      width = Math.max(1, Math.floor(window.innerWidth * dpr));
      height = Math.max(1, Math.floor(window.innerHeight * dpr));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    };
    resize();

    const pointerTarget = { x: 0.5, y: 0.72 };
    const pointerCur = { x: 0.5, y: 0.72 };
    const curAccent: [number, number, number] = [...targetAccentRef.current];

    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = e.clientX / Math.max(1, window.innerWidth);
      pointerTarget.y = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    };

    let rafId: number | null = null;
    const startMs = performance.now();

    const render = (now: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      pointerCur.x += (pointerTarget.x - pointerCur.x) * 0.045;
      pointerCur.y += (pointerTarget.y - pointerCur.y) * 0.045;

      const tgt = targetAccentRef.current;
      curAccent[0] += (tgt[0] - curAccent[0]) * 0.04;
      curAccent[1] += (tgt[1] - curAccent[1]) * 0.04;
      curAccent[2] += (tgt[2] - curAccent[2]) * 0.04;

      gl.uniform1f(uTime, (now - startMs) * 0.001);
      gl.uniform2f(uResolution, width, height);
      gl.uniform2f(uPointer, pointerCur.x, pointerCur.y);
      gl.uniform3f(uAccent, curAccent[0], curAccent[1], curAccent[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    };

    const onVisibility = () => {
      if (!document.hidden && rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    rafId = requestAnimationFrame(render);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [enableDesktopWebGL]);

  const isPremier = activeDivision === "LEAGUE_1";

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#08090a]" aria-hidden="true">
      {/* Option C: Desktop-only GLSL Flow Field Shader */}
      {enableDesktopWebGL && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full opacity-95 mix-blend-screen"
        />
      )}

      {/* Option A: Compositor-only Drifting Aurora Orbs (works smoothly at 60fps on mobile & desktop) */}
      <div
        className="mm-aurora-a absolute -top-36 left-1/4 h-[460px] w-[560px] rounded-full blur-[130px] transition-colors duration-1000"
        style={{
          backgroundColor: isPremier ? "rgba(212,175,55,0.12)" : "rgba(45,212,191,0.12)",
        }}
      />
      <div
        className="mm-aurora-b absolute -right-24 top-16 h-[380px] w-[460px] rounded-full blur-[130px] transition-colors duration-1000"
        style={{
          backgroundColor: isPremier ? "rgba(180,120,30,0.08)" : "rgba(20,140,150,0.085)",
        }}
      />
      <div
        className="mm-aurora-c absolute -left-24 top-64 h-[340px] w-[420px] rounded-full blur-[140px] transition-colors duration-1000"
        style={{
          backgroundColor: isPremier ? "rgba(255,220,130,0.05)" : "rgba(94,234,212,0.055)",
        }}
      />

      {/* Option B: Architectural Telemetry Grid + Curved Running Track Lanes */}
      <div
        className="mm-grid-drift absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.024) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.024) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse 85% 58% at 50% 8%, black 30%, transparent 95%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 85% 58% at 50% 8%, black 30%, transparent 95%)",
        }}
      />

      {/* Subtle Stadium Track Lane Curves */}
      <svg
        viewBox="0 0 1440 560"
        fill="none"
        className="absolute inset-x-0 top-0 h-[520px] w-full opacity-[0.32]"
        preserveAspectRatio="xMidYMin slice"
      >
        <defs>
          <linearGradient id="mm-lane-fade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="white" stopOpacity="0" />
            <stop offset="50%" stopColor={isPremier ? "#d4af37" : "#2dd4bf"} stopOpacity="0.22" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M -120 420 Q 720 110 1560 420"
          stroke="url(#mm-lane-fade)"
          strokeWidth="1"
        />
        <path
          d="M -120 462 Q 720 146 1560 462"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth="1"
        />
        <path
          d="M -120 504 Q 720 182 1560 504"
          stroke="rgba(255,255,255,0.04)"
          strokeWidth="1"
        />
        <path
          d="M -120 546 Q 720 218 1560 546"
          stroke="rgba(255,255,255,0.025)"
          strokeWidth="1"
        />
      </svg>

      {/* Subtle Film Grain Texture */}
      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.7) 0.5px, transparent 0.5px)",
          backgroundSize: "4px 4px",
        }}
      />

      <style>{`
        @keyframes mmAuroraA {
          0%, 100% { transform: translate3d(0px, 0px, 0) scale(1); }
          50% { transform: translate3d(56px, 28px, 0) scale(1.08); }
        }
        @keyframes mmAuroraB {
          0%, 100% { transform: translate3d(0px, 0px, 0) scale(1); }
          50% { transform: translate3d(-48px, 34px, 0) scale(1.06); }
        }
        @keyframes mmAuroraC {
          0%, 100% { transform: translate3d(0px, 0px, 0) scale(1); }
          50% { transform: translate3d(38px, -26px, 0) scale(1.05); }
        }
        @keyframes mmGridDrift {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(0, 56px, 0); }
        }
        .mm-aurora-a { will-change: transform; animation: mmAuroraA 42s ease-in-out infinite; }
        .mm-aurora-b { will-change: transform; animation: mmAuroraB 54s ease-in-out infinite; }
        .mm-aurora-c { will-change: transform; animation: mmAuroraC 62s ease-in-out infinite; }
        .mm-grid-drift { will-change: transform; animation: mmGridDrift 38s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .mm-aurora-a, .mm-aurora-b, .mm-aurora-c, .mm-grid-drift {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
