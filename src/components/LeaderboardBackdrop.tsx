"use client";

import React, { useEffect, useRef } from "react";
import type { LeagueTier } from "@/lib/league2027";

const VERT_300 = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

/**
 * Custom 3D Ray-Cast WebGL2 GLSL Shader:
 * - Banked 6-lane 400m stadium endurance track in 3D perspective (1 lane per division runner)
 * - 6 live cadence-modulated runner transponder pulses + exponential slipstream wakes
 * - 3D displaced topographic elevation hills & fwidth()-antialiased contour isolines surrounding the track apron
 * - Precision architectural blueprint grid with '+' fiducial crosshairs & Moiré-free horizon filtering
 * - 3D ground-projected cursor LiDAR ring + smooth scroll/pointer camera parallax
 */
const FRAG_300 = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform vec3 uAccent;
uniform float uScroll;
uniform float uVariant; // 0.0 = leaderboard overview, 1.0 = dossier lane-side view

const float PI = 3.14159265359;
const float HALF_STRAIGHT = 11.5;
const float INNER_RADIUS = 7.8;
const float LANE_WIDTH = 0.78;
const float NUM_LANES = 6.0;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * valueNoise(p);
    p = rot * p * 2.03;
    a *= 0.5;
  }
  return v;
}

// Signed radial distance outward from the stadium track's inner curb rail
float stadiumInnerDist(vec2 xz) {
  vec2 q = vec2(xz.x, max(abs(xz.y) - HALF_STRAIGHT, 0.0));
  return length(q) - INNER_RADIUS;
}

// 3D Elevation heightfield: precision-leveled stadium bowl with banked turns + surrounding 3D topo hills
float terrainHeight(vec2 xz) {
  float d = stadiumInnerDist(xz);
  float trackW = NUM_LANES * LANE_WIDTH;

  // Superelevation banking on the two semicircular bends
  float turnFactor = smoothstep(HALF_STRAIGHT - 1.5, HALF_STRAIGHT + 4.5, abs(xz.y));
  float laneNorm = clamp(d / trackW, 0.0, 1.2);
  float inTrackMask = 1.0 - smoothstep(trackW, trackW + 2.2, d);
  float banking = turnFactor * laneNorm * 0.24 * inTrackMask * smoothstep(-1.5, 0.2, d);

  // Outer & infield topographic relief
  float outerHillMask = smoothstep(trackW + 0.8, trackW + 9.5, d);
  float infieldMask = smoothstep(-1.2, -5.8, d) * 0.22;
  float n = fbm(xz * 0.095 + vec2(0.0, uTime * 0.012));
  float ridge = pow(clamp(n * 1.15, 0.0, 1.0), 1.45);
  float hills = (ridge * 2.65 * outerHillMask) + (n * 0.55 * infieldMask);

  return banking + hills;
}

// Continuous seam-free arc-length parameter [0, P) around the 400m stadium oval at radius r
float stadiumArc(vec2 xz, float r, out float perimeter) {
  float L = HALF_STRAIGHT;
  perimeter = 4.0 * L + 2.0 * PI * r;

  if (xz.y > L) {
    // Far bend: xz.y - L > 0 strictly, so atan has zero branch-cut discontinuity
    float theta = atan(xz.y - L, xz.x); // 0 -> PI
    return 2.0 * L + theta * r;
  } else if (xz.y < -L) {
    // Near bend: -(xz.y + L) > 0 strictly, so atan has zero branch-cut discontinuity
    float theta = atan(-(xz.y + L), -xz.x); // 0 -> PI
    return 4.0 * L + PI * r + theta * r;
  } else if (xz.x >= 0.0) {
    // Home / right straight (-L -> +L)
    return xz.y + L;
  } else {
    // Back / left straight (+L -> -L)
    return 2.0 * L + PI * r + (L - xz.y);
  }
}

// Anti-aliased 1px grid/contour line extractor with automatic Moire horizon suppression
float aaLine(float coord, float thickness) {
  float fw = fwidth(coord);
  float distToInt = abs(fract(coord - 0.5) - 0.5);
  float antiMoire = smoothstep(0.48, 0.10, fw);
  return (1.0 - smoothstep(0.0, fw * thickness, distToInt)) * antiMoire;
}

// Ray-terrain intersection helper
bool traceTerrain(vec3 ro, vec3 rd, out vec3 hitPos, out float hitT) {
  if (rd.y >= -0.012) return false;
  float t = (0.35 - ro.y) / rd.y;
  t = max(t, 0.5);
  for (int i = 0; i < 5; i++) {
    vec3 p = ro + rd * t;
    float h = terrainHeight(p.xz);
    t += (p.y - h) / (-rd.y + 0.32);
  }
  if (t <= 0.0 || t > 110.0) return false;
  hitT = t;
  hitPos = ro + rd * t;
  return true;
}

void buildCamera(vec2 ptr, out vec3 ro, out vec3 camRight, out vec3 camUp, out vec3 camFwd) {
  float scrollZ = clamp(uScroll * 0.0045, 0.0, 5.5);

  // Leaderboard: elevated 3/4 stadium turn & straightaway drone view
  // Dossier: closer, lower track-side telemetry view along the outer bend
  vec3 roLead = vec3(-11.2 + ptr.x * 1.6, 6.8 + ptr.y * 0.85, -15.5 + scrollZ);
  vec3 taLead = vec3(3.2 + ptr.x * 0.6, -0.5, 4.5 + scrollZ * 0.7);

  vec3 roDoss = vec3(9.4 + ptr.x * 1.1, 4.3 + ptr.y * 0.65, -12.8 + scrollZ);
  vec3 taDoss = vec3(5.8 + ptr.x * 0.4, -0.35, 6.2 + scrollZ * 0.7);

  ro = mix(roLead, roDoss, uVariant);
  vec3 ta = mix(taLead, taDoss, uVariant);

  camFwd = normalize(ta - ro);
  camRight = normalize(cross(camFwd, vec3(0.0, 1.0, 0.0)));
  camUp = cross(camRight, camFwd);
}

void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 ndc = vec2((uv.x - 0.5) * 2.0 * aspect, (uv.y - 0.5) * 2.0);
  vec2 ptr = (uPointer - 0.5) * 2.0;

  vec3 ro, camRight, camUp, camFwd;
  buildCamera(ptr, ro, camRight, camUp, camFwd);

  // Subtle 35mm cinema lens projection
  float focal = 1.62;
  vec3 rd = normalize(camRight * ndc.x + camUp * ndc.y + camFwd * focal);

  // Project cursor ray into 3D world space for ground-plane LiDAR scanner
  vec2 ptrNdc = vec2((uPointer.x - 0.5) * 2.0 * aspect, (uPointer.y - 0.5) * 2.0);
  vec3 ptrRd = normalize(camRight * ptrNdc.x + camUp * ptrNdc.y + camFwd * focal);
  vec3 ptrWorld = vec3(0.0);
  float ptrT = 0.0;
  bool hasPtrHit = traceTerrain(ro, ptrRd, ptrWorld, ptrT);

  // Base deep carbon-obsidian atmosphere + subtle horizon rim glow
  vec3 baseBg = vec3(0.022, 0.025, 0.032);
  float horizonBand = exp(-abs(rd.y + 0.025) * 16.0);
  vec3 col = baseBg + uAccent * (horizonBand * 0.075) + vec3(0.03, 0.038, 0.048) * horizonBand * 0.5;

  // Unconditional clamped ray-terrain trace so all fwidth() derivatives execute in 100% uniform control flow (zero Metal/ANGLE seam)
  float groundMask = smoothstep(-0.006, -0.028, rd.y);
  vec3 safeRd = vec3(rd.x, min(rd.y, -0.012), rd.z);
  float t = max(0.5, (0.35 - ro.y) / safeRd.y);
  for (int i = 0; i < 5; i++) {
    vec3 stepPos = ro + safeRd * t;
    float h = terrainHeight(stepPos.xz);
    t += (stepPos.y - h) / (-safeRd.y + 0.32);
  }
  t = clamp(t, 0.5, 115.0);
  vec3 pos = ro + safeRd * t;

  vec2 xz = pos.xz;
  float elev = terrainHeight(xz);
  float distFog = exp(-t * 0.025) * smoothstep(96.0, 22.0, t) * groundMask;

  // 3D World-Space Cursor LiDAR proximity
  float lidarDist = hasPtrHit ? length(xz - ptrWorld.xz) : 999.0;
  float lidarSpot = hasPtrHit ? exp(-lidarDist * 0.34) : 0.0;
  float lidarRing = hasPtrHit
    ? smoothstep(0.18, 0.0, abs(lidarDist - 3.4)) * exp(-t * 0.02) * 0.35
    : 0.0;

  // ── 1. ARCHITECTURAL BLUEPRINT GRID & '+' FIDUCIAL CROSSHAIRS ──
  vec2 majorCoord = xz * 0.25; // 4m major cells
  vec2 minorCoord = xz * 1.25; // 0.8m sub-cells

  float majorGrid = max(aaLine(majorCoord.x, 1.15), aaLine(majorCoord.y, 1.15));
  float minorGrid = max(aaLine(minorCoord.x, 1.0), aaLine(minorCoord.y, 1.0));

  // '+' crosshairs at 4m grid intersections
  vec2 cellFract = abs(fract(majorCoord - 0.5) - 0.5);
  float fwMajor = max(fwidth(majorCoord.x), fwidth(majorCoord.y));
  float crossArm = step(max(cellFract.x, cellFract.y), 0.055);
  float crossLine = 1.0 - smoothstep(0.0, fwMajor * 1.3, min(cellFract.x, cellFract.y));
  float crosshairs = crossArm * crossLine * smoothstep(0.35, 0.08, fwMajor);

  vec3 gridCol = vec3(0.78, 0.83, 0.90) * (majorGrid * 0.052 + crosshairs * 0.14);
  gridCol += uAccent * (minorGrid * (0.012 + lidarSpot * 0.075) + crosshairs * lidarSpot * 0.22);

  // ── 2. 3D TOPOGRAPHIC ELEVATION CONTOUR ISOLINES ──
  float d = stadiumInnerDist(xz);
  float trackW = NUM_LANES * LANE_WIDTH;
  float outsideTrack = smoothstep(trackW + 0.3, trackW + 2.4, d) + smoothstep(-0.4, -2.5, d);

  float contourMinor = aaLine(elev * 3.2, 1.15) * outsideTrack;
  float contourMajor = aaLine(elev * 0.8, 1.45) * outsideTrack;

  vec3 topoCol = vec3(0.75, 0.80, 0.88) * (contourMinor * 0.048);
  topoCol += mix(vec3(0.85, 0.90, 0.96), uAccent, 0.65) * (contourMajor * (0.095 + lidarSpot * 0.18));

  // ── 3. 6-LANE 400M STADIUM ENDURANCE TRACK & RUNNER TRANSPONDERS ──
  float laneCoord = d / LANE_WIDTH;
  float fwLane = fwidth(laneCoord);
  float onTrack = smoothstep(-0.08, 0.04, laneCoord) *
    (1.0 - smoothstep(NUM_LANES - 0.04, NUM_LANES + 0.08, laneCoord));

  // Subtle matte carbon-rubber track bed contrast + alternating lane tone
  float laneIndex = clamp(floor(laneCoord), 0.0, NUM_LANES - 1.0);
  float altLane = mod(laneIndex, 2.0);
  vec3 trackSurface = uAccent * (onTrack * (0.018 + altLane * 0.009 + lidarSpot * 0.035));

  // 7 razor-sharp 1px lane dividers (0..6)
  float laneLines = aaLine(laneCoord, 1.25) *
    smoothstep(-0.35, -0.02, laneCoord) *
    (1.0 - smoothstep(NUM_LANES + 0.02, NUM_LANES + 0.35, laneCoord));

  // Inner #1 rail & outer #6 rail catch extra anodized highlight
  float innerCurb = 1.0 - smoothstep(0.0, max(0.02, fwLane * 1.6), abs(laneCoord));
  float outerCurb = 1.0 - smoothstep(0.0, max(0.02, fwLane * 1.6), abs(laneCoord - NUM_LANES));

  vec3 trackLinesCol = vec3(0.86, 0.90, 0.96) * (laneLines * (0.115 + lidarSpot * 0.16));
  trackLinesCol += uAccent * ((innerCurb * 0.30 + outerCurb * 0.16) * smoothstep(0.45, 0.08, fwLane));

  // Distance sector hash marks & 6 live runner telemetry pulses (uniform derivative evaluation)
  float laneCenterR = INNER_RADIUS + (laneIndex + 0.5) * LANE_WIDTH;
  float perim = 1.0;
  float arc = stadiumArc(xz, laneCenterR, perim);

  float tickWave = sin((arc / perim) * 80.0 * PI);
  float fwTick = fwidth(tickWave);
  float tickLine = (1.0 - smoothstep(0.0, max(0.001, fwTick * 1.15), abs(tickWave))) *
    smoothstep(0.65, 0.14, fwTick);
  float nearLaneEdge = smoothstep(0.26, 0.46, abs(fract(laneCoord) - 0.5));
  trackLinesCol += vec3(0.85, 0.90, 0.95) * (tickLine * nearLaneEdge * onTrack * 0.09);

  // Start / Finish timing gate line at z = 0 on the home straight (xz.x > 0)
  float fwZ = fwidth(xz.y);
  float finishGate = (1.0 - smoothstep(0.0, max(0.03, fwZ * 1.8), abs(xz.y))) *
    onTrack *
    step(0.0, xz.x);
  trackLinesCol += uAccent * (finishGate * 0.32);

  // 6 Runner Transponder Comets (one in each of the 6 division lanes)
  float laneCenterDist = abs(fract(laneCoord) - 0.5);
  float laneProfile = exp(-laneCenterDist * laneCenterDist * 26.0);

  float seed = laneIndex * 1.6180339;
  float speed = 4.4 - laneIndex * 0.28 + sin(seed * 3.1) * 0.18;
  float runnerPos = mod(uTime * speed + fract(seed) * perim, perim);
  float behind = mod(runnerPos - arc + perim, perim);
  float cadence = 0.86 + 0.14 * sin(uTime * 17.5 + laneIndex * 2.1);

  float wake = exp(-behind * 0.34) * smoothstep(14.0, 0.0, behind);
  float head = exp(-behind * 4.8) * cadence;
  float aheadGlow = exp(-mod(arc - runnerPos + perim, perim) * 3.5) * 0.35;

  float leaderWeight = (laneIndex < 0.5) ? 1.0 : (laneIndex < 2.5 ? 0.72 : 0.48);
  vec3 pulseTint = mix(vec3(0.78, 0.86, 0.96), uAccent * 1.25, leaderWeight);
  vec3 runnerPulsesCol =
    pulseTint * laneProfile * onTrack * (wake * 0.34 + head * 0.95 + aheadGlow * 0.3);

  // Ground-projected 3D LiDAR cursor ring
  vec3 lidarCol = uAccent * (lidarRing * 0.42 + lidarSpot * 0.035);

  vec3 worldCol =
    (gridCol + topoCol + trackSurface + trackLinesCol + runnerPulsesCol + lidarCol) * distFog;
  col += worldCol;

  // Optical readability vignette: rich 3D visibility in top hero & side margins, calm obsidian behind dense table cells
  vec2 centerDelta = (uv - vec2(0.5, 0.42)) * vec2(1.05, 1.25);
  float centerTableAtten = mix(0.54, 1.0, smoothstep(0.14, 0.68, length(centerDelta)));
  float topHeroBoost = smoothstep(0.35, 0.95, uv.y) * 0.22;
  float outerVignette = smoothstep(1.38, 0.42, length((uv - 0.5) * vec2(1.15, 1.05)));

  col *= (centerTableAtten + topHeroBoost) * mix(0.65, 1.0, outerVignette);

  // Subtle ACES-inspired highlight roll-off so transponder heads gleam without harsh clipping
  col = col / (1.0 + col * 0.35);

  fragColor = vec4(col, 1.0);
}
`;

// WebGL1 fallback shader (if a browser/device lacks WebGL2)
const VERT_100 = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAG_100 = `
precision mediump float;
varying vec2 vUv;
uniform float uTime;
uniform vec2 uResolution;
uniform vec3 uAccent;
void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / max(1.0, uResolution.y);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
  float gX = smoothstep(0.97, 1.0, cos(p.x * 26.0));
  float gY = smoothstep(0.97, 1.0, cos((p.y - uTime * 0.03) * 26.0));
  float mask = smoothstep(0.05, 0.85, uv.y);
  vec3 col = vec3(0.022, 0.025, 0.032) + uAccent * ((gX + gY) * 0.08 * mask);
  gl_FragColor = vec4(col, 1.0);
}
`;

const GOLD_RGB: [number, number, number] = [0.855, 0.705, 0.245]; // #dab43f anodized gold
const TEAL_RGB: [number, number, number] = [0.176, 0.831, 0.749]; // #2dd4bf telemetry teal

export default function LeaderboardBackdrop({
  activeDivision,
  variant = "leaderboard",
}: {
  activeDivision: LeagueTier;
  variant?: "leaderboard" | "dossier";
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ensureLoopRef = useRef<(() => void) | null>(null);
  const targetAccentRef = useRef<[number, number, number]>(
    activeDivision === "LEAGUE_1" ? GOLD_RGB : TEAL_RGB
  );
  const targetVariantRef = useRef<number>(variant === "dossier" ? 1.0 : 0.0);

  useEffect(() => {
    targetAccentRef.current = activeDivision === "LEAGUE_1" ? GOLD_RGB : TEAL_RGB;
    ensureLoopRef.current?.();
  }, [activeDivision]);

  useEffect(() => {
    targetVariantRef.current = variant === "dossier" ? 1.0 : 0.0;
    ensureLoopRef.current?.();
  }, [variant]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Prefer WebGL2 for hardware screen-space derivatives (fwidth) & highp 3D ray-casting
    const gl2 = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
    });

    const gl =
      gl2 ??
      canvas.getContext("webgl", {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      });

    if (!gl) return;

    const isWebGL2 = Boolean(gl2);
    const vertSrc = isWebGL2 ? VERT_300 : VERT_100;
    const fragSrc = isWebGL2 ? FRAG_300 : FRAG_100;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn("[LeaderboardBackdrop] Shader compile warning:", gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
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
    const uScroll = gl.getUniformLocation(prog, "uScroll");
    const uVariant = gl.getUniformLocation(prog, "uVariant");

    let width = 1;
    let height = 1;
    const resize = () => {
      // Cap DPR at 1.75 for crisp 1px fwidth lines without burning 3x retina fill-rate
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = Math.max(1, Math.floor(window.innerWidth * dpr));
      height = Math.max(1, Math.floor(window.innerHeight * dpr));
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    };
    resize();

    const pointerTarget = { x: 0.52, y: 0.62 };
    const pointerCur = { x: 0.52, y: 0.62 };
    let scrollTarget = typeof window !== "undefined" ? window.scrollY : 0;
    let scrollCur = scrollTarget;
    const curAccent: [number, number, number] = [...targetAccentRef.current];
    let curVariant = targetVariantRef.current;

    const onPointerMove = (e: PointerEvent) => {
      pointerTarget.x = e.clientX / Math.max(1, window.innerWidth);
      pointerTarget.y = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    };

    const onScroll = () => {
      scrollTarget = window.scrollY;
    };

    let rafId: number | null = null;
    const startMs = performance.now();

    const drawFrame = (elapsedSec: number) => {
      if (uTime) gl.uniform1f(uTime, elapsedSec);
      if (uResolution) gl.uniform2f(uResolution, width, height);
      if (uPointer) gl.uniform2f(uPointer, pointerCur.x, pointerCur.y);
      if (uAccent) gl.uniform3f(uAccent, curAccent[0], curAccent[1], curAccent[2]);
      if (uScroll) gl.uniform1f(uScroll, scrollCur);
      if (uVariant) gl.uniform1f(uVariant, curVariant);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    const render = (now: number) => {
      if (document.hidden) {
        rafId = null;
        return;
      }

      pointerCur.x += (pointerTarget.x - pointerCur.x) * 0.05;
      pointerCur.y += (pointerTarget.y - pointerCur.y) * 0.05;
      scrollCur += (scrollTarget - scrollCur) * 0.07;

      const tgt = targetAccentRef.current;
      curAccent[0] += (tgt[0] - curAccent[0]) * 0.055;
      curAccent[1] += (tgt[1] - curAccent[1]) * 0.055;
      curAccent[2] += (tgt[2] - curAccent[2]) * 0.055;

      curVariant += (targetVariantRef.current - curVariant) * 0.06;

      if (mqReduce.matches) {
        // Static high-precision 3D frame when reduced motion is preferred
        curAccent[0] = tgt[0];
        curAccent[1] = tgt[1];
        curAccent[2] = tgt[2];
        curVariant = targetVariantRef.current;
        drawFrame(12.5);
        rafId = null;
        return;
      }

      drawFrame((now - startMs) * 0.001);
      rafId = requestAnimationFrame(render);
    };

    const ensureLoop = () => {
      if (!document.hidden && rafId === null) {
        rafId = requestAnimationFrame(render);
      }
    };
    ensureLoopRef.current = ensureLoop;

    const onResize = () => {
      resize();
      ensureLoop();
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", ensureLoop);
    mqReduce.addEventListener("change", ensureLoop);

    rafId = requestAnimationFrame(render);

    return () => {
      ensureLoopRef.current = null;
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", ensureLoop);
      mqReduce.removeEventListener("change", ensureLoop);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  // Trigger a redraw if division changes while prefers-reduced-motion is active
  const isPremier = activeDivision === "LEAGUE_1";

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060709]"
      aria-hidden="true"
    >
      {/* Full-Viewport 3D Ray-Cast Topographic Endurance Track & Runner Telemetry Shader */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        style={{ willChange: "transform" }}
      />

      {/* Subtle Single-Source Top Key Light Leak (shifts Gold <-> Teal with Division) */}
      <div
        className="absolute -top-44 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full blur-[150px] transition-colors duration-700"
        style={{
          backgroundColor: isPremier
            ? "rgba(218, 180, 63, 0.075)"
            : "rgba(45, 212, 191, 0.075)",
        }}
      />

      {/* Fine 3% Tactile Film Grain (removes digital banding on dark gradients) */}
      <div
        className="absolute inset-0 opacity-[0.03] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.84' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
    </div>
  );
}
