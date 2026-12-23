"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AudioProvider } from "@/components/AudioProvider";

import NowPlaying from "@/components/NowPlaying";

export default function AudioRoot({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hideAudioPill =
    pathname?.startsWith("/welcome") ||
    pathname?.startsWith("/registrations-2027") ||
    pathname?.startsWith("/onboarding-2027") ||
    pathname?.startsWith("/waiting-room") ||
    pathname?.startsWith("/2026");

  return (
    <AudioProvider>
      {children}
      {/* Mobile Music Player (centered bottom pill on mobile) */}
      {!hideAudioPill && (
        <div className="fixed bottom-4 left-0 right-0 z-[100] sm:hidden flex justify-center items-center pointer-events-none">
            <div className="pointer-events-auto bg-black/80 backdrop-blur-2xl border border-white/10 rounded-full p-1 shadow-2xl flex items-center justify-center">
                <NowPlaying />
            </div>
        </div>
      )}
    </AudioProvider>
  );
}
