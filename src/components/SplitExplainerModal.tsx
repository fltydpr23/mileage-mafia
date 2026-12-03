"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import SplitRelayVisual from "@/components/SplitRelayVisual";

export default function SplitExplainerModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-2 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="How Split Points work"
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#0c0c0e] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-4 py-2.5 sm:px-5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
            How Split Points Work
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-sm text-neutral-200 transition-[background-color,transform] duration-150 hover:bg-white/[0.14] active:scale-[0.94]"
          >
            ✕
          </button>
        </div>

        <div className="overflow-y-auto overscroll-contain">
          <SplitRelayVisual embedded />
        </div>
      </div>
    </div>,
    document.body
  );
}
