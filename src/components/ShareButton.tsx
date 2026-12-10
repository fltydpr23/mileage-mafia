"use client";

import React, { useState } from "react";

interface ShareButtonProps {
  title: string;
  text: string;
  urlPath?: string;
  label?: string;
  className?: string;
}

export default function ShareButton({
  title,
  text,
  urlPath,
  label = "Share",
  className = "",
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined"
        ? urlPath
          ? `${window.location.origin}${urlPath}`
          : window.location.href
        : "";

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url: shareUrl });
        return;
      } catch (err) {
        // User cancelled or native share unavailable; fall back to clipboard only if non-AbortError
        if (err instanceof Error && err.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${text}\n${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`mm-machined-btn inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/10 hover:border-white/25 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-200 hover:text-white active:scale-95 transition-all cursor-pointer shrink-0 ${className}`}
      aria-label={`Share ${title}`}
    >
      <span>{copied ? "Copied ✓" : label}</span>
      {!copied && <span aria-hidden="true">↗</span>}
    </button>
  );
}
