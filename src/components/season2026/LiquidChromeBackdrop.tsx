"use client";

import React, { useEffect, useRef, useState } from "react";

const VERTEX_SHADER = `
attribute vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

/**
 * Liquid Dark Chrome / Caustic Waves fragment shader (Apple M-series / Linear dark titanium).
 * - Domain-warped trigonometric wave field -> analytical surface normals
 * - Dual grazing-angle studio rim lights + Fresnel caustic edge highlights
 * - Smoothly interpolates accent RGB tint per story beat & responds gently to touch/pointer
 * - Mobile-safe mediump precision so every Android Mali / Adreno & iOS GPU compiles cleanly at 60fps
 */
const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform vec3 uAccent;

float waveHeight(vec2 p, float t) {
  vec2 q = vec2(
    sin(p.x * 1.35 + t * 0.32 + cos(p.y * 1.15 - t * 0.24)),
    cos(p.y * 1.45 - t * 0.28 + sin(p.x * 1.25 + t * 0.21))
  );
  vec2 r = vec2(
    sin(p.x * 2.10 - q.y * 1.45 + t * 0.41),
    cos(p.y * 2.05 + q.x * 1.45 - t * 0.36)
  );
  float h = sin(p.x * 1.6 + r.x * 1.35) * cos(p.y * 1.5 + r.y * 1.35);
  h += 0.42 * sin((p.x + p.y) * 2.7 - r.y * 1.1 + t * 0.48);
  h += 0.18 * cos((p.x - p.y) * 4.1 + q.x * 1.6 - t * 0.55);
  return h;
}

void main() {
  vec2 uv = gl_FragCoord.xy / max(uResolution, vec2(1.0));
  float aspect = uResolution.x / max(uResolution.y, 1.0);

  vec2 p = (uv - 0.5) * vec2(aspect, 1.0) * 2.35;
  vec2 ptr = (uPointer - 0.5) * vec2(aspect, 1.0) * 2.35;

  // Subtle touch/pointer ripple depression in the liquid metal surface
  float distPtr = length(p - ptr);
  float ripple = exp(-distPtr * 1.85) * 0.24 * sin(distPtr * 7.5 - uTime * 2.4);

  float eps = 0.018;
  float h0 = waveHeight(p, uTime) + ripple;
  float hx = waveHeight(p + vec2(eps, 0.0), uTime);
  float hy = waveHeight(p + vec2(0.0, eps), uTime);

  vec3 normal = normalize(vec3(-(hx - h0) / eps * 0.42, -(hy - h0) / eps * 0.42, 1.0));
  vec3 viewDir = normalize(vec3(-p * 0.22, 1.0));

  // Studio key & rim lights
  vec3 lightKey = normalize(vec3(-0.48, 0.62, 0.62));
  vec3 lightRim = normalize(vec3(0.68, -0.45, 0.58));

  vec3 halfKey = normalize(lightKey + viewDir);
  vec3 halfRim = normalize(lightRim + viewDir);

  float specKey = pow(max(dot(normal, halfKey), 0.0), 46.0);
  float specTight = pow(max(dot(normal, halfKey), 0.0), 140.0);
  float specRim = pow(max(dot(normal, halfRim), 0.0), 32.0);
  float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.4);

  // Rich jewel-toned liquid metal body infused vividly with the active runner's house color
  float radialBloom = smoothstep(1.45, 0.05, length((uv - vec2(0.5, 0.54)) * vec2(1.05, 0.95)));
  vec3 baseDark = vec3(0.012, 0.015, 0.022) + uAccent * (0.14 + 0.16 * radialBloom);
  vec3 chromeSheen = mix(vec3(0.78, 0.84, 0.92), uAccent, 0.58);

  vec3 col = baseDark;
  // Vivid sub-surface color glow inside liquid wave swells
  float subGlow = smoothstep(-0.85, 0.95, h0);
  col += uAccent * subGlow * 0.20;
  col += chromeSheen * specKey * 0.26;
  col += mix(vec3(0.98, 0.99, 1.0), uAccent, 0.35) * specTight * 0.40;
  col += uAccent * specRim * 0.52;
  col += uAccent * fresnel * 0.34;

  // Saturated caustic ridge line where wave curvature peaks
  float ridge = smoothstep(0.52, 0.98, abs(h0) * 0.62);
  col += mix(chromeSheen, uAccent, 0.78) * ridge * 0.14;

  // Soft edge vignette keeps white typography crisp while preserving rich color saturation
  float vig = smoothstep(1.58, 0.22, length((uv - 0.5) * vec2(1.04, 1.10)));
  col *= mix(0.48, 1.0, vig);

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

export default function LiquidChromeBackdrop({
  accentRgb = [0.65, 0.95, 0.99],
}: {
  /** Normalized 0..1 RGB tuple controlling the caustic rim light per story beat */
  accentRgb?: [number, number, number];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetAccentRef = useRef<[number, number, number]>(accentRgb);
  const currentAccentRef = useRef<[number, number, number]>(accentRgb);
  const pointerRef = useRef<{ x: number; y: number; tx: number; ty: number }>({
    x: 0.5,
    y: 0.62,
    tx: 0.5,
    ty: 0.62,
  });
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    targetAccentRef.current = accentRgb;
  }, [accentRgb]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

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
      setWebglFailed(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      setWebglFailed(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      setWebglFailed(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      setWebglFailed(true);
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
    const uPointer = gl.getUniformLocation(program, "uPointer");
    const uAccent = gl.getUniformLocation(program, "uAccent");

    // Cap DPR to 1.0 on mobile viewports (<768px): smooth caustic waves have no sharp 1px edges,
    // cutting fragment shader pixel fill-rate by 4x-9x on iPhone 12 mini & budget Androids at 60fps.
    const isLowConcurrency =
      typeof navigator !== "undefined" &&
      (navigator.hardwareConcurrency || 4) <= 4;

    const resize = () => {
      const isMobileViewport = window.innerWidth < 768;
      const maxDpr = isMobileViewport ? 1.0 : isLowConcurrency ? 1.0 : 1.35;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.max(1, Math.floor(window.innerWidth * dpr));
      const h = Math.max(1, Math.floor(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();

    const onPointerMove = (e: PointerEvent) => {
      pointerRef.current.tx = e.clientX / Math.max(1, window.innerWidth);
      pointerRef.current.ty = 1.0 - e.clientY / Math.max(1, window.innerHeight);
    };

    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let raf = 0;
    const startMs = performance.now();

    const render = (now: number) => {
      if (document.visibilityState === "hidden") {
        raf = requestAnimationFrame(render);
        return;
      }

      const elapsed = reducedMotion ? 2.4 : (now - startMs) * 0.001;

      // Smoothly interpolate pointer and accent tint
      const p = pointerRef.current;
      p.x += (p.tx - p.x) * 0.06;
      p.y += (p.ty - p.y) * 0.06;

      const cur = currentAccentRef.current;
      const tgt = targetAccentRef.current;
      cur[0] += (tgt[0] - cur[0]) * 0.045;
      cur[1] += (tgt[1] - cur[1]) * 0.045;
      cur[2] += (tgt[2] - cur[2]) * 0.045;

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform2f(uPointer, p.x, p.y);
      gl.uniform3f(uAccent, cur[0], cur[1], cur[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reducedMotion) {
        raf = requestAnimationFrame(render);
      }
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(120%_80%_at_50%_15%,rgba(56,189,248,0.12),rgba(4,5,8,1)_70%)]"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
