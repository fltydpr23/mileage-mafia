"use client";

import { useEffect, useRef } from "react";

const TRACK_SRC = "/audio/Barbra%20Streisand.mp3";
const TARGET_VOLUME = 0.7;

/**
 * Plays the 2026 Wrapped soundtrack at 70% volume.
 * Browsers block autoplay without a gesture, so we try immediately and
 * fall back to the first tap/click/key press. Stops when leaving /2026.
 */
export default function WrappedMusic({ muted = false }: { muted?: boolean }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef(muted);

  useEffect(() => {
    mutedRef.current = muted;
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    const audio = new Audio(TRACK_SRC);
    audio.muted = mutedRef.current;
    audioRef.current = audio;
    audio.loop = true;
    audio.volume = TARGET_VOLUME;
    audio.preload = "auto";

    let started = false;
    const events = ["pointerdown", "touchend", "keydown"] as const;

    const detach = () =>
      events.forEach((ev) => window.removeEventListener(ev, tryPlay));

    function tryPlay() {
      if (started) return;
      audio
        .play()
        .then(() => {
          started = true;
          detach();
        })
        .catch(() => {
          /* still blocked; wait for the next gesture */
        });
    }

    events.forEach((ev) =>
      window.addEventListener(ev, tryPlay, { passive: true })
    );
    tryPlay();

    const onVisibility = () => {
      if (document.visibilityState === "hidden") audio.pause();
      else if (started) void audio.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      detach();
      document.removeEventListener("visibilitychange", onVisibility);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  return null;
}
