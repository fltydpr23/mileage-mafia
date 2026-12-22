"use client";

import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { EnrichedRunner, LeaderboardGlobalStats } from "@/app/leaderboard/page";
import type { LeagueTier, RunnerSplitRow } from "@/lib/league2027";
import {
  CHALLENGERS_PLAYOFF_WIN_BONUS,
  CHALLENGERS_SPLIT_WINNER_BONUS,
  SPLIT_PODIUM_BONUSES,
} from "@/lib/registration";

interface ShareStandingsModalProps {
  open: boolean;
  onClose: () => void;
  activeDivision: LeagueTier;
  horizonLabel: string;
  deadlineLabel: string;
  isFullYear: boolean;
  rows: RunnerSplitRow[];
  runnerMap: ReadonlyMap<string, EnrichedRunner>;
  globalStats: LeaderboardGlobalStats;
}

function fmtInt(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  return Math.round(n).toLocaleString("en-IN");
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function ShareStandingsModal({
  open,
  onClose,
  activeDivision,
  horizonLabel,
  deadlineLabel,
  isFullYear,
  rows,
  runnerMap,
  globalStats,
}: ShareStandingsModalProps) {
  const [busy, setBusy] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const isPremier = activeDivision === "LEAGUE_1";
  const accentHex = isPremier ? "#d4af37" : "#2dd4bf";
  const divTitle = isPremier ? "Premier League" : "Challengers League";
  const displayRows = rows.slice(0, 10);

  const buildPngBlob = useCallback(async (): Promise<Blob | null> => {
    const W = 1080;
    const rowH = 74;
    const listH = Math.max(1, displayRows.length) * rowH;
    const H = Math.max(1180, 460 + listH + 160);

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Deep matte background
    ctx.fillStyle = "#08090b";
    ctx.fillRect(0, 0, W, H);

    // Top radial league glow
    const grad = ctx.createRadialGradient(W * 0.5, 60, 20, W * 0.5, 60, 620);
    grad.addColorStop(
      0,
      isPremier ? "rgba(212,175,55,0.18)" : "rgba(45,212,191,0.18)"
    );
    grad.addColorStop(1, "rgba(8,9,11,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 680);

    // Subtle 54px grid
    ctx.strokeStyle = "rgba(255,255,255,0.025)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 54) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 54) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Outer card frame
    const pad = 56;
    drawRoundedRect(ctx, pad, pad, W - pad * 2, H - pad * 2, 36);
    ctx.fillStyle = "rgba(15,16,19,0.92)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.1)";
    ctx.lineWidth = 2;
    ctx.stroke();

    const innerX = pad + 48;
    const innerR = W - pad - 48;

    // Eyebrow
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.arc(innerX + 8, pad + 62, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "600 22px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#a1a6b0";
    ctx.textAlign = "left";
    ctx.fillText(
      `MILEAGE MAFIA  ·  SEASON 03  ·  THRU WK ${globalStats.currentWeek}`,
      innerX + 28,
      pad + 70
    );

    // Division Headline
    ctx.font = "700 64px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(divTitle, innerX, pad + 150);

    // Sub-headline (Split & Deadline)
    ctx.font = "500 25px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#8a8f98";
    ctx.fillText(`${horizonLabel}  ·  Deadline ${deadlineLabel}`, innerX, pad + 194);

    // Prize Pool Right Badge
    ctx.textAlign = "right";
    ctx.font = "500 20px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#8a8f98";
    ctx.fillText("CLUB PRIZE POOL", innerR, pad + 122);
    ctx.font = "700 44px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(`₹${globalStats.totalPot.toLocaleString("en-IN")}`, innerR, pad + 172);

    // Table Header Bar
    const tableTop = pad + 244;
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(innerX, tableTop);
    ctx.lineTo(innerR, tableTop);
    ctx.stroke();

    ctx.font = "600 19px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#62666d";
    ctx.textAlign = "left";
    ctx.fillText("POS", innerX, tableTop + 38);
    ctx.fillText("RUNNER", innerX + 86, tableTop + 38);
    ctx.textAlign = "right";
    ctx.fillText("YTD KM", innerR - 250, tableTop + 38);
    ctx.fillText("GOAL %", innerR - 120, tableTop + 38);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(isFullYear ? "RANK %" : "SPLIT PTS", innerR, tableTop + 38);

    let y = tableTop + 58;
    displayRows.forEach((row, idx) => {
      const full = runnerMap.get(row.name.trim().toLowerCase());
      const ytd = full?.yearlyKm ?? row.yearlyKmToDate;
      const pct = full?.completion ?? row.annualCompletionPct;

      if (idx === 0) {
        drawRoundedRect(ctx, innerX - 18, y + 6, innerR - innerX + 36, rowH - 8, 16);
        ctx.fillStyle = isPremier
          ? "rgba(212,175,55,0.09)"
          : "rgba(45,212,191,0.09)";
        ctx.fill();
      } else {
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(innerX, y + 4);
        ctx.lineTo(innerR, y + 4);
        ctx.stroke();
      }

      const textY = y + 49;
      ctx.textAlign = "left";
      ctx.font = "600 25px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = idx < 3 && isPremier ? accentHex : "#8a8f98";
      ctx.fillText(String(row.position).padStart(2, "0"), innerX, textY);

      ctx.font = "600 28px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(row.name, innerX + 86, textY);

      ctx.textAlign = "right";
      ctx.font = "500 24px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = "#a1a6b0";
      ctx.fillText(`${fmtInt(ytd)} km`, innerR - 250, textY);
      ctx.fillText(`${pct.toFixed(1)}%`, innerR - 120, textY);

      ctx.font = "700 30px system-ui, -apple-system, sans-serif";
      ctx.fillStyle = idx === 0 ? accentHex : "#ffffff";
      ctx.fillText(
        isFullYear ? `${pct.toFixed(1)}%` : `${Math.round(row.splitPoints)}`,
        innerR,
        textY
      );

      y += rowH;
    });

    // Footer rule summary
    const footY = H - pad - 44;
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(innerX, footY - 40);
    ctx.lineTo(innerR, footY - 40);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.font = "500 20px system-ui, -apple-system, sans-serif";
    ctx.fillStyle = "#8a8f98";
    ctx.fillText(
      isPremier
        ? "1 km = 1 pt · +10 weekly target bonus · Split Top 3: ₹1k / ₹750 / ₹500"
        : `1 km = 1 pt · +10 weekly bonus · #1 Auto-Promotes (+₹${CHALLENGERS_SPLIT_WINNER_BONUS}) · #2 Playoff (+₹${CHALLENGERS_PLAYOFF_WIN_BONUS} if won)`,
      innerX,
      footY
    );

    return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
  }, [
    displayRows,
    divTitle,
    globalStats.currentWeek,
    globalStats.totalPot,
    horizonLabel,
    deadlineLabel,
    isFullYear,
    isPremier,
    accentHex,
    runnerMap,
  ]);

  const handleDownloadPng = async () => {
    setBusy(true);
    try {
      const blob = await buildPngBlob();
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mileage-mafia-${isPremier ? "premier" : "challengers"}-wk${
        globalStats.currentWeek
      }.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } finally {
      setBusy(false);
    }
  };

  const handleNativeShareImage = async () => {
    setBusy(true);
    try {
      const blob = await buildPngBlob();
      if (!blob) return;
      const file = new File(
        [blob],
        `mileage-mafia-${isPremier ? "premier" : "challengers"}-wk${
          globalStats.currentWeek
        }.png`,
        { type: "image/png" }
      );
      if (
        typeof navigator !== "undefined" &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `Mileage Mafia · ${divTitle}`,
          text: `${divTitle} Standings (${horizonLabel} · Week ${globalStats.currentWeek})`,
          files: [file],
        });
        return;
      }
      // Fallback on desktop browsers without file-share support: download PNG directly
      await handleDownloadPng();
    } catch {
      // User dismissed share sheet
    } finally {
      setBusy(false);
    }
  };

  const handleCopySummary = async () => {
    const lines = [
      `MILEAGE MAFIA · ${divTitle.toUpperCase()} (${horizonLabel} · Wk ${globalStats.currentWeek})`,
      ...displayRows.map((r) => {
        const full = runnerMap.get(r.name.trim().toLowerCase());
        const pct = (full?.completion ?? r.annualCompletionPct).toFixed(1);
        return `${r.position}. ${r.name} — ${Math.round(r.splitPoints)} pts (${pct}%)`;
      }),
      `Deadline: ${deadlineLabel}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {}
  };

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/80 p-2 backdrop-blur-md sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Share standings card"
    >
      <div
        className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-white/[0.1] bg-[#0c0d10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Chrome */}
        <div className="flex shrink-0 items-center justify-between border-b border-white/[0.07] px-4 py-3 sm:px-5">
          <span className="text-xs font-medium text-[#8a8f98]">
            Screenshot or share standings card
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share preview"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/[0.05] text-xs text-[#d0d6e0] hover:bg-white/[0.1] hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Clean Screenshot-Ready Broadcast Card */}
        <div className="overflow-y-auto overscroll-contain p-4 sm:p-5">
          <div
            className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#08090b] p-5"
            style={{
              backgroundImage: isPremier
                ? "radial-gradient(ellipse 90% 45% at 50% 0%, rgba(212,175,55,0.14), transparent 70%)"
                : "radial-gradient(ellipse 90% 45% at 50% 0%, rgba(45,212,191,0.14), transparent 70%)",
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a8f98]">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: accentHex }}
                  />
                  <span>Mileage Mafia · Thru Wk {globalStats.currentWeek}</span>
                </div>
                <h3 className="mt-1 text-xl font-semibold tracking-tight text-white">
                  {divTitle}
                </h3>
                <p className="text-[11px] text-[#8a8f98]">
                  {horizonLabel} · Deadline{" "}
                  <span className="text-amber-200 underline decoration-amber-400/60 underline-offset-2">
                    {deadlineLabel}
                  </span>
                </p>
              </div>

              <div className="text-right">
                <div className="text-[10px] uppercase tracking-[0.12em] text-[#62666d]">
                  Prize Pool
                </div>
                <div className="text-base font-semibold tabular-nums text-white">
                  ₹{globalStats.totalPot.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-[24px_minmax(0,1fr)_52px_48px] items-center gap-2 border-t border-white/[0.08] pt-2.5 text-[10px] font-medium uppercase tracking-[0.1em] text-[#62666d]">
              <span>#</span>
              <span>Runner</span>
              <span className="text-right">Year</span>
              <span className="text-right text-white">{isFullYear ? "Goal" : "Pts"}</span>
            </div>

            <ul className="mt-1.5 divide-y divide-white/[0.05]">
              {displayRows.map((row, idx) => {
                const full = runnerMap.get(row.name.trim().toLowerCase());
                const pct = full?.completion ?? row.annualCompletionPct;
                const splitPrize =
                  !isFullYear && isPremier && idx < 3 ? SPLIT_PODIUM_BONUSES[idx] : null;
                const chalAutoPrize =
                  !isFullYear && !isPremier && idx === 0
                    ? CHALLENGERS_SPLIT_WINNER_BONUS
                    : null;
                const chalPlayoffPrize =
                  !isFullYear && !isPremier && idx === 1
                    ? CHALLENGERS_PLAYOFF_WIN_BONUS
                    : null;

                return (
                  <li
                    key={row.name}
                    className="grid grid-cols-[24px_minmax(0,1fr)_52px_48px] items-center gap-2 py-2 text-xs tabular-nums"
                  >
                    <span
                      className="font-mono text-[11px] font-semibold"
                      style={{ color: idx < 3 && isPremier ? accentHex : "#8a8f98" }}
                    >
                      {String(row.position).padStart(2, "0")}
                    </span>

                    <div className="flex min-w-0 items-baseline gap-1.5">
                      <span className="truncate font-medium text-white">{row.name}</span>
                      {splitPrize && (
                        <span className="shrink-0 text-[10px] text-[#e5c76b]">
                          ₹{splitPrize}
                        </span>
                      )}
                      {chalAutoPrize && (
                        <span className="shrink-0 text-[10px] text-[#5eead4]">
                          ₹{chalAutoPrize}
                        </span>
                      )}
                      {chalPlayoffPrize && (
                        <span
                          className="shrink-0 text-[10px] text-amber-300"
                          title="Paid only if #2 wins Playoff"
                        >
                          ₹{chalPlayoffPrize}*
                        </span>
                      )}
                    </div>

                    <span className="text-right text-[11px] text-[#8a8f98]">
                      {pct.toFixed(0)}%
                    </span>

                    <span
                      className="text-right font-semibold"
                      style={{ color: idx === 0 ? accentHex : "#ffffff" }}
                    >
                      {isFullYear ? `${pct.toFixed(1)}%` : Math.round(row.splitPoints)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-3.5 border-t border-white/[0.07] pt-2.5 text-[10px] text-[#62666d]">
              {isPremier
                ? "1 km = 1 pt · +10 wkly target bonus · Split Top 3: ₹1k / ₹750 / ₹500"
                : `1 km = 1 pt · +10 wkly bonus · #1 Auto-Promotes (+₹${CHALLENGERS_SPLIT_WINNER_BONUS}) · *#2 Playoff (+₹${CHALLENGERS_PLAYOFF_WIN_BONUS} if won)`}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid shrink-0 grid-cols-3 gap-2 border-t border-white/[0.07] bg-[#0a0b0d] px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 sm:px-5 sm:pb-4">
          <button
            type="button"
            disabled={busy}
            onClick={handleNativeShareImage}
            className="min-h-[42px] cursor-pointer rounded-xl bg-white px-3 py-2 text-xs font-semibold text-neutral-950 transition-[background-color,transform] duration-150 hover:bg-neutral-200 active:scale-[0.96] disabled:opacity-50"
          >
            {busy ? "Rendering…" : "Share PNG"}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={handleDownloadPng}
            className="min-h-[42px] cursor-pointer rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-white transition-[background-color,transform] duration-150 hover:bg-white/[0.08] active:scale-[0.96] disabled:opacity-50"
          >
            Save PNG
          </button>

          <button
            type="button"
            onClick={handleCopySummary}
            className="min-h-[42px] cursor-pointer rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#d0d6e0] transition-[background-color,transform] duration-150 hover:bg-white/[0.08] hover:text-white active:scale-[0.96]"
          >
            {copiedText ? "Copied ✓" : "Copy Text"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
