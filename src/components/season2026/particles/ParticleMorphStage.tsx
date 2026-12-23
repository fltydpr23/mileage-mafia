"use client";

import React, { useEffect, useRef } from "react";
import { getParticleShape, type ParticleShapeId } from "./particleShapes";

const VERTEX_SHADER = `
attribute vec3 aStartPos;
attribute vec3 aTargetPos;
attribute vec3 aDisp; // Real Newtonian cursor wake displacement (desktop fine-pointer)
attribute vec3 aMeta; // x: phase, y: role (0=lattice, 1=animated stream/spark), z: brightness

uniform float uTime;
uniform float uMorph;
uniform float uSpinMode; // 0=gentle, 1=orbit360, 2=static/stream, 3=pendulum
uniform vec2 uResolution;
uniform vec2 uOffset;
uniform float uScale;
uniform float uPointBase;

varying float vAlpha;
varying float vRole;

mat2 rot2d(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  float localT = clamp((uMorph - aMeta.x * 0.18) / 0.82, 0.0, 1.0);
  float eased = localT * localT * localT * (localT * (localT * 6.0 - 15.0) + 10.0);

  vec3 pos = mix(aStartPos, aTargetPos, eased);

  // Smooth spiral dispersion mid-morph, locking cleanly onto exact halftone lattice at localT = 1.0
  float burst = sin(localT * 3.14159265);
  float swirlAng = aMeta.x * 6.2831853 + uTime * 1.6;
  pos += vec3(
    cos(swirlAng) * 0.34,
    sin(swirlAng * 1.25) * 0.28,
    sin(swirlAng) * 0.34
  ) * burst;

  float pulseBoost = 0.0;
  if (aMeta.y > 0.5) {
    if (uSpinMode > 2.5) {
      // Metronome pendulum sweep
      float swing = sin(uTime * 3.1) * 0.44;
      vec2 pivoted = pos.xy - vec2(0.0, -0.54);
      pivoted = rot2d(swing) * pivoted;
      pos.xy = pivoted + vec2(0.0, -0.54);
      pulseBoost = 0.35;
    } else if (uSpinMode > 1.5) {
      // Horizontal aerodynamic wind-tunnel stream
      pos.x = mod(pos.x + 1.3 + uTime * (0.45 + aMeta.x * 0.55), 2.6) - 1.3;
      pulseBoost = 0.2;
    } else {
      // Travelling comet pulse (Kashmir -> Kanyakumari / track runners / rising sparkles)
      float wave = fract(aMeta.x - uTime * 0.52);
      pulseBoost = smoothstep(0.28, 0.0, abs(wave - 0.5)) * 0.85;
    }
  }

  // 3D Showcase Rotation
  if (uSpinMode > 0.5 && uSpinMode < 1.5) {
    pos.xz = rot2d(uTime * 0.55) * pos.xz;
    pos.yz = rot2d(0.16) * pos.yz;
  } else if (uSpinMode < 0.5 || uSpinMode > 2.5) {
    pos.xz = rot2d(sin(uTime * 0.48) * 0.26) * pos.xz;
    pos.yz = rot2d(cos(uTime * 0.38) * 0.11) * pos.yz;
  }

  // Add physical Newtonian cursor wake displacement!
  float dispMag = length(aDisp);
  pos = pos * uScale + aDisp;

  float camZ = 2.65;
  float zDist = max(0.6, camZ - pos.z);
  float persp = 1.65 / zDist;

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 ndc = vec2((pos.x * persp) / max(0.62, aspect * 0.85), pos.y * persp) + uOffset;

  gl_Position = vec4(ndc, 0.0, 1.0);

  float depthBright = clamp((pos.z + 1.1) * 0.58, 0.42, 1.25);
  float kineticFlash = clamp(dispMag * 1.4, 0.0, 0.55);
  gl_PointSize = uPointBase * persp * (0.82 + aMeta.z * 0.44 + pulseBoost * 0.55 + kineticFlash * 0.4);
  vAlpha = clamp(aMeta.z * depthBright + pulseBoost + kineticFlash, 0.22, 1.0);
  vRole = aMeta.y + pulseBoost + kineticFlash;
}
`;

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 uColor;
uniform float uOpacity;

varying float vAlpha;
varying float vRole;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r2 = dot(c, c);
  if (r2 > 0.25) discard;

  float r = sqrt(r2) * 2.0;
  // Sharper dot core for crisp Nothing-OS / Linear dot-matrix definition
  float core = smoothstep(0.62, 0.08, r);
  float halo = pow(1.0 - r, 2.2);

  vec3 hotCore = mix(uColor, vec3(1.0), 0.76 + clamp(vRole * 0.24, 0.0, 0.24));
  vec3 col = mix(uColor * 1.2, hotCore, core);

  float alpha = (core * 0.72 + halo * 0.48) * vAlpha * uOpacity;
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

function compile(
  gl: WebGLRenderingContext,
  type: number,
  src: string
): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function spinModeToFloat(mode: "orbit" | "gentle" | "static" | "pendulum"): number {
  if (mode === "orbit") return 1.0;
  if (mode === "static") return 2.0;
  if (mode === "pendulum") return 3.0;
  return 0.0;
}

export default function ParticleMorphStage({
  shape,
  accentRgb,
  offsetY = 0.26,
  scale = 0.66,
  opacity = 0.92,
}: {
  shape: ParticleShapeId;
  accentRgb: [number, number, number];
  offsetY?: number;
  scale?: number;
  opacity?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef<{
    gl: WebGLRenderingContext | null;
    startBuf: WebGLBuffer | null;
    targetBuf: WebGLBuffer | null;
    dispBuf: WebGLBuffer | null;
    metaBuf: WebGLBuffer | null;
    count: number;
    currentPositions: Float32Array | null;
    startPositions: Float32Array | null;
    targetPositions: Float32Array | null;
    disp: Float32Array | null;
    vel: Float32Array | null;
    hasActivePhysics: boolean;
    morphStartMs: number;
    morphDurationMs: number;
    spinModeFloat: number;
    targetColor: [number, number, number];
    currentColor: [number, number, number];
    targetOffsetY: number;
    currentOffsetY: number;
    targetScale: number;
    currentScale: number;
    targetOpacity: number;
    currentOpacity: number;
    cursor: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      active: boolean;
    };
  }>({
    gl: null,
    startBuf: null,
    targetBuf: null,
    dispBuf: null,
    metaBuf: null,
    count: 0,
    currentPositions: null,
    startPositions: null,
    targetPositions: null,
    disp: null,
    vel: null,
    hasActivePhysics: false,
    morphStartMs: 0,
    morphDurationMs: 1050,
    spinModeFloat: 0,
    targetColor: accentRgb,
    currentColor: [...accentRgb],
    targetOffsetY: offsetY,
    currentOffsetY: offsetY,
    targetScale: scale,
    currentScale: scale,
    targetOpacity: opacity,
    currentOpacity: opacity,
    cursor: { x: 9, y: 9, vx: 0, vy: 0, active: false },
  });

  useEffect(() => {
    stateRef.current.targetColor = accentRgb;
  }, [accentRgb]);

  useEffect(() => {
    stateRef.current.targetOffsetY = offsetY;
    stateRef.current.targetScale = scale;
    stateRef.current.targetOpacity = opacity;
  }, [offsetY, scale, opacity]);

  useEffect(() => {
    const st = stateRef.current;
    if (!st.gl || !st.startBuf || !st.targetBuf || !st.metaBuf || st.count === 0) {
      return;
    }

    const now = performance.now();
    const prevT = Math.min(
      1,
      (now - st.morphStartMs) / Math.max(1, st.morphDurationMs)
    );
    const eased = prevT * prevT * prevT * (prevT * (prevT * 6 - 15) + 10);

    if (st.startPositions && st.targetPositions && st.currentPositions) {
      for (let i = 0; i < st.currentPositions.length; i++) {
        st.currentPositions[i] =
          st.startPositions[i] +
          (st.targetPositions[i] - st.startPositions[i]) * eased;
      }
      st.startPositions.set(st.currentPositions);
    }

    const nextCloud = getParticleShape(shape, st.count);
    st.targetPositions = nextCloud.positions;
    st.spinModeFloat = spinModeToFloat(nextCloud.spinMode);
    st.morphStartMs = now;

    const gl = st.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, st.startBuf);
    gl.bufferData(gl.ARRAY_BUFFER, st.startPositions, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, st.targetBuf);
    gl.bufferData(gl.ARRAY_BUFFER, nextCloud.positions, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, st.metaBuf);
    gl.bufferData(gl.ARRAY_BUFFER, nextCloud.meta, gl.STATIC_DRAW);
  }, [shape]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      (canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        powerPreference: "high-performance",
      }) as WebGLRenderingContext | null) ||
      (canvas.getContext("experimental-webgl", {
        alpha: true,
      }) as WebGLRenderingContext | null);

    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Enable real velocity-wake cursor dispersion strictly on fine-pointer desktop devices
    // so mobile stays effortless & zero-CPU-overhead!
    const isDesktopCursor = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    const isLowCore =
      typeof navigator !== "undefined" &&
      (navigator.hardwareConcurrency || 4) <= 4;
    const isCompactScreen = window.innerWidth < 768;

    const count = !isDesktopCursor || isCompactScreen
      ? isLowCore
        ? 1500
        : 2000
      : 3200;
    const maxDpr = !isDesktopCursor || isCompactScreen ? 1.2 : isLowCore ? 1.25 : 1.7;

    const initialCloud = getParticleShape(shape, count);
    const dispersed = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) {
      dispersed[i] = initialCloud.positions[i] * 1.75;
    }

    const dispArray = new Float32Array(count * 3);
    const velArray = new Float32Array(count * 3);

    const startBuf = gl.createBuffer();
    const targetBuf = gl.createBuffer();
    const dispBuf = gl.createBuffer();
    const metaBuf = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, startBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dispersed, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
    gl.bufferData(gl.ARRAY_BUFFER, initialCloud.positions, gl.STATIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, dispBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dispArray, gl.DYNAMIC_DRAW);

    gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
    gl.bufferData(gl.ARRAY_BUFFER, initialCloud.meta, gl.STATIC_DRAW);

    const aStartPos = gl.getAttribLocation(prog, "aStartPos");
    const aTargetPos = gl.getAttribLocation(prog, "aTargetPos");
    const aDisp = gl.getAttribLocation(prog, "aDisp");
    const aMeta = gl.getAttribLocation(prog, "aMeta");

    const uTime = gl.getUniformLocation(prog, "uTime");
    const uMorph = gl.getUniformLocation(prog, "uMorph");
    const uSpinMode = gl.getUniformLocation(prog, "uSpinMode");
    const uResolution = gl.getUniformLocation(prog, "uResolution");
    const uOffset = gl.getUniformLocation(prog, "uOffset");
    const uScale = gl.getUniformLocation(prog, "uScale");
    const uPointBase = gl.getUniformLocation(prog, "uPointBase");
    const uColor = gl.getUniformLocation(prog, "uColor");
    const uOpacity = gl.getUniformLocation(prog, "uOpacity");

    const st = stateRef.current;
    st.gl = gl;
    st.startBuf = startBuf;
    st.targetBuf = targetBuf;
    st.dispBuf = dispBuf;
    st.metaBuf = metaBuf;
    st.count = count;
    st.startPositions = dispersed;
    st.targetPositions = initialCloud.positions;
    st.currentPositions = new Float32Array(count * 3);
    st.disp = dispArray;
    st.vel = velArray;
    st.spinModeFloat = spinModeToFloat(initialCloud.spinMode);
    st.morphStartMs = performance.now();

    let currentDpr = 1;
    const resize = () => {
      currentDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.max(1, Math.floor(window.innerWidth * currentDpr));
      const h = Math.max(1, Math.floor(window.innerHeight * currentDpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();

    const onMouseMove = (e: MouseEvent) => {
      if (!isDesktopCursor) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      if (st.cursor.active) {
        st.cursor.vx = nx - st.cursor.x;
        st.cursor.vy = ny - st.cursor.y;
      }
      st.cursor.x = nx;
      st.cursor.y = ny;
      st.cursor.active = true;
      st.hasActivePhysics = true;
    };

    const onMouseLeave = () => {
      st.cursor.active = false;
      st.cursor.vx = 0;
      st.cursor.vy = 0;
    };

    window.addEventListener("resize", resize, { passive: true });
    if (isDesktopCursor) {
      window.addEventListener("mousemove", onMouseMove, { passive: true });
      document.addEventListener("mouseleave", onMouseLeave, { passive: true });
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let raf = 0;
    const bootMs = performance.now();

    const render = (now: number) => {
      if (document.visibilityState === "hidden") {
        raf = requestAnimationFrame(render);
        return;
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const tSec = reducedMotion ? 1.2 : (now - bootMs) * 0.001;
      const morphT = reducedMotion
        ? 1.0
        : Math.min(1.0, (now - st.morphStartMs) / st.morphDurationMs);

      st.currentColor[0] += (st.targetColor[0] - st.currentColor[0]) * 0.065;
      st.currentColor[1] += (st.targetColor[1] - st.currentColor[1]) * 0.065;
      st.currentColor[2] += (st.targetColor[2] - st.currentColor[2]) * 0.065;
      st.currentOffsetY += (st.targetOffsetY - st.currentOffsetY) * 0.085;
      st.currentScale += (st.targetScale - st.currentScale) * 0.085;
      st.currentOpacity += (st.targetOpacity - st.currentOpacity) * 0.085;

      // Skip vertex/fragment draw completely when scene particles are hidden (e.g. Target Guide)
      if (st.currentOpacity < 0.015 && st.targetOpacity <= 0.01) {
        if (!reducedMotion) {
          raf = requestAnimationFrame(render);
        }
        return;
      }

      // ── REAL NEWTONIAN VELOCITY + SWIRL WAKE CURSOR DISPERSION (Desktop Only) ──
      if (
        isDesktopCursor &&
        !reducedMotion &&
        st.hasActivePhysics &&
        st.targetPositions &&
        st.disp &&
        st.vel
      ) {
        const aspect = canvas.width / Math.max(1, canvas.height);
        const xDiv = Math.max(0.62, aspect * 0.85);
        const rotAng =
          st.spinModeFloat > 0.5 && st.spinModeFloat < 1.5
            ? tSec * 0.55
            : st.spinModeFloat < 0.5 || st.spinModeFloat > 2.5
            ? Math.sin(tSec * 0.48) * 0.26
            : 0;
        const cosR = Math.cos(rotAng);
        const sinR = Math.sin(rotAng);

        const cx = st.cursor.x;
        const cy = st.cursor.y;
        const cvx = st.cursor.vx;
        const cvy = st.cursor.vy;
        const cursorSpeed = Math.hypot(cvx, cvy);
        const cursorActive = st.cursor.active;

        const tgt = st.targetPositions;
        const disp = st.disp;
        const vel = st.vel;
        const sc = st.currentScale;
        const offY = st.currentOffsetY;
        const radius = 0.24;
        const radiusSq = radius * radius;

        let maxEnergy = 0;

        for (let i = 0; i < count; i++) {
          const i3 = i * 3;
          let dx = disp[i3];
          let dy = disp[i3 + 1];
          let dz = disp[i3 + 2];
          let vx = vel[i3];
          let vy = vel[i3 + 1];
          let vz = vel[i3 + 2];

          if (cursorActive) {
            // Rotated 3D world position of particle + current displacement
            const bx = tgt[i3];
            const by = tgt[i3 + 1];
            const bz = tgt[i3 + 2];
            const rx = (bx * cosR - bz * sinR) * sc + dx;
            const ry = by * sc + dy;
            const rz = (bx * sinR + bz * cosR) * sc + dz;

            const persp = 1.65 / Math.max(0.6, 2.65 - rz);
            const sx = (rx * persp) / xDiv;
            const sy = ry * persp + offY;

            const diffX = (sx - cx) * aspect;
            const diffY = sy - cy;
            const dSq = diffX * diffX + diffY * diffY;

            if (dSq < radiusSq && dSq > 1e-7) {
              const d = Math.sqrt(dSq);
              const falloff = (1 - d / radius) * (1 - d / radius);
              const nx = diffX / d;
              const ny = diffY / d;

              // Blast outward radially + carry along cursor swipe wake + curl vortex + 3D Z-scatter!
              const blast = (0.014 + cursorSpeed * 0.65) * falloff;
              vx += nx * blast + cvx * falloff * 0.55 - ny * blast * 0.28;
              vy += ny * blast + cvy * falloff * 0.55 + nx * blast * 0.28;
              vz += (((i % 7) - 3) * 0.008 + cursorSpeed * 0.22) * falloff;
            }
          }

          // Smooth spring return (-k * disp) + air damping
          vx = (vx - dx * 0.052) * 0.885;
          vy = (vy - dy * 0.052) * 0.885;
          vz = (vz - dz * 0.052) * 0.885;

          dx += vx;
          dy += vy;
          dz += vz;

          disp[i3] = dx;
          disp[i3 + 1] = dy;
          disp[i3 + 2] = dz;
          vel[i3] = vx;
          vel[i3 + 1] = vy;
          vel[i3 + 2] = vz;

          const e =
            Math.abs(dx) +
            Math.abs(dy) +
            Math.abs(dz) +
            Math.abs(vx) +
            Math.abs(vy);
          if (e > maxEnergy) maxEnergy = e;
        }

        // Decay instantaneous cursor velocity between mousemove events
        st.cursor.vx *= 0.6;
        st.cursor.vy *= 0.6;

        gl.bindBuffer(gl.ARRAY_BUFFER, dispBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, disp);

        if (!cursorActive && maxEnergy < 0.0006) {
          disp.fill(0);
          vel.fill(0);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, disp);
          st.hasActivePhysics = false;
        }
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, startBuf);
      gl.enableVertexAttribArray(aStartPos);
      gl.vertexAttribPointer(aStartPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, targetBuf);
      gl.enableVertexAttribArray(aTargetPos);
      gl.vertexAttribPointer(aTargetPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, dispBuf);
      gl.enableVertexAttribArray(aDisp);
      gl.vertexAttribPointer(aDisp, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, metaBuf);
      gl.enableVertexAttribArray(aMeta);
      gl.vertexAttribPointer(aMeta, 3, gl.FLOAT, false, 0, 0);

      gl.uniform1f(uTime, tSec);
      gl.uniform1f(uMorph, morphT);
      gl.uniform1f(uSpinMode, st.spinModeFloat);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform2f(uOffset, 0.0, st.currentOffsetY);
      gl.uniform1f(uScale, st.currentScale);
      gl.uniform1f(
        uPointBase,
        (!isDesktopCursor || isCompactScreen ? 3.1 : isLowCore ? 3.0 : 2.65) *
          currentDpr
      );
      gl.uniform3f(
        uColor,
        Math.min(1, st.currentColor[0] * 1.15 + 0.14),
        Math.min(1, st.currentColor[1] * 1.15 + 0.14),
        Math.min(1, st.currentColor[2] * 1.15 + 0.14)
      );
      gl.uniform1f(uOpacity, st.currentOpacity);

      gl.drawArrays(gl.POINTS, 0, count);

      if (!reducedMotion) {
        raf = requestAnimationFrame(render);
      }
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      if (isDesktopCursor) {
        window.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseleave", onMouseLeave);
      }
      gl.deleteBuffer(startBuf);
      gl.deleteBuffer(targetBuf);
      gl.deleteBuffer(dispBuf);
      gl.deleteBuffer(metaBuf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      st.gl = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] h-full w-full"
    />
  );
}
