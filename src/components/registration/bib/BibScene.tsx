"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BIB_H, BIB_W, drawBib, type BibData, type BibFonts } from "./drawBib";

/** Width of the centered form column in RegistrationShell (max-w-[880px]). */
const COLUMN_PX = 880;

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

type Props = {
  data: BibData;
  /** prefers-reduced-motion: render one static frame per change, no float, tilt or spin. */
  reduced: boolean;
  /** Flips to true once, when the entry is confirmed. Triggers the single spin. */
  celebrate: boolean;
};

function Bib({ data, reduced, celebrate }: Props) {
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);
  const viewport = useThree((s) => s.viewport);
  const invalidate = useThree((s) => s.invalidate);

  const group = useRef<THREE.Group>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const anim = useRef({ intro: 0, rx: 0, ry: 0 });
  const spin = useRef(1); // 1 = idle, 0..1 = spinning

  // ── Texture: a 2D canvas drawn with the page's own fonts ───────────────────
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = BIB_W;
    canvas.height = BIB_H;
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return t;
  }, [gl]);

  useEffect(() => () => texture.dispose(), [texture]);

  const dataRef = useRef<BibData>(data);
  const fontsRef = useRef<BibFonts>({
    display: "system-ui, sans-serif",
    mono: "ui-monospace, monospace",
  });

  const redraw = useCallback(() => {
    const ctx = (texture.image as HTMLCanvasElement).getContext("2d");
    if (!ctx) return;
    drawBib(ctx, dataRef.current, fontsRef.current);
    texture.needsUpdate = true;
    invalidate();
  }, [texture, invalidate]);

  const { name, pledge, entryNo } = data;
  useEffect(() => {
    dataRef.current = { name, pledge, entryNo };
    redraw();
  }, [name, pledge, entryNo, redraw]);

  // Resolve next/font family names from CSS variables, then redraw once they've loaded.
  useEffect(() => {
    let cancelled = false;
    const root = document.querySelector(".reg-root");
    const style = root ? getComputedStyle(root) : getComputedStyle(document.body);
    const display =
      style.getPropertyValue("--font-reg-numeral").trim() ||
      style.getPropertyValue("--font-reg-display").trim() ||
      "system-ui, sans-serif";
    const mono =
      style.getPropertyValue("--font-reg-mono").trim() ||
      style.getPropertyValue("--font-geist-mono").trim() ||
      "ui-monospace, monospace";
    fontsRef.current = { display, mono };
    redraw();

    Promise.all([
      document.fonts.load(`900 100px ${display}`),
      document.fonts.load(`700 32px ${mono}`),
    ])
      .then(() => {
        if (!cancelled) redraw();
      })
      .catch(() => {
        /* fallback fonts are already drawn */
      });

    return () => {
      cancelled = true;
    };
  }, [redraw]);

  // ── Input: one passive listener, no React state ────────────────────────────
  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);

  useEffect(() => {
    if (celebrate && !reduced) spin.current = 0;
  }, [celebrate, reduced]);

  // ── Layout: sit in the right-hand gutter beside the centered column ────────
  const unitsPerPx = viewport.width / size.width;
  const gutter = Math.max(0, (size.width - COLUMN_PX) / 2);
  const bibPx = clamp(gutter - 40, 168, 300);
  const w = bibPx * unitsPerPx;
  const h = (w * BIB_H) / BIB_W;
  const thickness = w * 0.03;
  const x = (size.width / 2 - gutter / 2) * unitsPerPx;
  const floatAmp = w * 0.025;

  useFrame((state, delta) => {
    const g = group.current;
    if (!g || reduced) return;

    const dt = Math.min(delta, 0.05);
    const a = anim.current;
    const t = state.clock.elapsedTime;

    a.intro = Math.min(1, a.intro + dt / 0.5);
    g.scale.setScalar(0.94 + 0.06 * easeOutCubic(a.intro));

    const targetX = -pointer.current.y * 0.16 + Math.sin(t * 0.37) * 0.03;
    const targetY = pointer.current.x * 0.38 + Math.sin(t * 0.5) * 0.06;
    a.rx = THREE.MathUtils.damp(a.rx, targetX, 4, dt);
    a.ry = THREE.MathUtils.damp(a.ry, targetY, 4, dt);

    let extra = 0;
    if (spin.current < 1) {
      spin.current = Math.min(1, spin.current + dt / 0.9);
      extra = spin.current < 1 ? easeOutCubic(spin.current) * Math.PI * 2 : 0;
    }

    g.rotation.set(a.rx, a.ry + extra, 0);
    g.position.y = Math.sin(t * 0.7) * floatAmp;
  });

  return (
    <group position={[x, 0, 0]}>
      <group ref={group}>
        <mesh>
          <boxGeometry args={[w, h, thickness]} />
          {[0, 1, 2, 3, 5].map((i) => (
            <meshStandardMaterial
              key={i}
              attach={`material-${i}`}
              color="#d8d3c8"
              roughness={0.75}
              metalness={0.08}
            />
          ))}
          <meshStandardMaterial
            attach="material-4"
            map={texture}
            emissiveMap={texture}
            emissive="#ffffff"
            emissiveIntensity={0.35}
            roughness={0.6}
            metalness={0.05}
          />
        </mesh>
      </group>
    </group>
  );
}

export default function BibScene(props: Props) {
  const [ready, setReady] = useState(false);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[5] transition-opacity duration-500 ${
        ready ? "opacity-100" : "opacity-0"
      }`}
    >
      <Canvas
        dpr={[1, 1.75]}
        frameloop={props.reduced ? "demand" : "always"}
        flat
        camera={{ position: [0, 0, 10], fov: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        style={{ pointerEvents: "none" }}
        onCreated={() => setReady(true)}
      >
        <ambientLight intensity={0.85} />
        <directionalLight position={[3, 4, 6]} intensity={1.4} />
        <pointLight position={[-5, -3, 4]} intensity={36} color="#ff4d00" />
        <Bib {...props} />
      </Canvas>
    </div>
  );
}

