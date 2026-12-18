"use client";

import { useEffect, useRef, useState } from "react";

const STILLS = [
  "/media/onboarding/night-stride.jpg",
  "/media/onboarding/dawn-pack.jpg",
] as const;

/** Pure sprint segment of /lock-run.mp4 before the 00:07 cut. */
const LOOP_END_SEC = 6.35;

/**
 * Full-bleed 247 / SAYSKY editorial running backdrop:
 * - Base layer: high-contrast 35mm monochrome road-running campaign stills with subtle slow crossfade
 * - Motion layer: muted HTML5 running silhouette loop (/lock-run.mp4, 0–6.35s) blended into the shadows
 * - Respects prefers-reduced-motion (disables video & crossfade, holds crisp still photography)
 */
export default function Backdrop({ activeIndex = 0 }: { activeIndex?: number }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [cycleIdx, setCycleIdx] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => {
      setCycleIdx((n) => (n + 1) % STILLS.length);
    }, 14000);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || reducedMotion) return;

    const onTimeUpdate = () => {
      if (v.currentTime >= LOOP_END_SEC) {
        v.currentTime = 0.08;
        void v.play().catch(() => {});
      }
    };

    v.addEventListener("timeupdate", onTimeUpdate);
    void v.play().catch(() => {});

    return () => {
      v.removeEventListener("timeupdate", onTimeUpdate);
    };
  }, [reducedMotion]);

  const activeStill = (activeIndex + cycleIdx) % STILLS.length;

  return (
    <div className="reg-backdrop" aria-hidden="true">
      {/* 35mm Monochrome Campaign Stills */}
      {STILLS.map((src, idx) => (
        <img
          key={src}
          src={src}
          alt=""
          decoding="async"
          fetchPriority={idx === 0 ? "high" : "low"}
          className="reg-backdrop-still"
          data-active={idx === activeStill}
        />
      ))}

      {/* Gritty B&W Running Loop (subtle texture in midtones/highlights) */}
      {!reducedMotion ? (
        <video
          ref={videoRef}
          src="/lock-run.mp4"
          muted
          playsInline
          autoPlay
          loop
          preload="metadata"
          onCanPlay={() => setVideoReady(true)}
          className="reg-backdrop-video"
          data-ready={videoReady}
        />
      ) : null}

      {/* Exposure & Vignette Scrim for WCAG AAA Form Legibility */}
      <div className="reg-backdrop-scrim" />
    </div>
  );
}
