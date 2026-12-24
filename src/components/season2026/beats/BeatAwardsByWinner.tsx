"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import type { Superlative2026Award } from "@/lib/snapshot2026";
import MonolithPlaque from "../MonolithPlaque";
import { getRunnerAura } from "../runnerAura";

type WinnerGroup = {
  runnerId: string;
  runnerName: string;
  awards: Superlative2026Award[];
};

function splitEditorialTitle(title: string): { lead: string; italicTail: string } {
  const words = title.trim().split(/\s+/);
  if (words.length <= 1) return { lead: "", italicTail: title };
  return {
    lead: words.slice(0, -1).join(" "),
    italicTail: words[words.length - 1],
  };
}

/**
 * Scaled-down CNC-machined standoff bolt matching MonolithPlaque's corner pins.
 */
function MiniStandoffPin({
  positionCls,
  accentHex,
}: {
  positionCls: string;
  accentHex: string;
}) {
  return (
    <span
      aria-hidden="true"
      style={{
        background: `conic-gradient(from 40deg, #f8fafc 0deg, ${accentHex} 75deg, #161b26 165deg, #94a3b8 245deg, #0f131a 315deg, #f8fafc 360deg)`,
        boxShadow:
          "0 1.5px 3px rgba(0,0,0,0.9), 0 0 0 0.5px rgba(0,0,0,0.75), inset 0 0.5px 0.5px rgba(255,255,255,0.65)",
      }}
      className={`pointer-events-none absolute z-30 flex h-[7px] w-[7px] items-center justify-center rounded-full ${positionCls}`}
    >
      <span className="h-[3px] w-[3px] rounded-full bg-[#0a0d13]" />
    </span>
  );
}

/**
 * True scaled-down replica of MonolithPlaque for the bird's-eye Trophy Cabinet grid.
 * Preserves all 5 depth planes: anodized collar, 3D extruded undercarriage,
 * CNC-brushed titanium backplate, 4 corner standoff pins, floating optical acrylic
 * faceplate, and recessed engraved winner inlay well.
 */
function MiniMonolithPlaque({
  award,
  onSelect,
}: {
  award: Superlative2026Award;
  onSelect: () => void;
}) {
  const aura = getRunnerAura(award.winnerId);
  const { lead, italicTail } = splitEditorialTitle(award.title);

  const collarGradient = `linear-gradient(148deg, rgba(255,255,255,0.52) 0%, ${aura.borderTintCss} 26%, #181d27 56%, #0c0f15 80%, ${aura.borderTintCss} 100%)`;
  const extrusionShadow = `0 2px 0 0 #141923, 0 3px 0 0 ${aura.borderTintCss}, 0 10px 20px -8px rgba(0, 0, 0, 0.9)`;

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      style={{
        background: collarGradient,
        boxShadow: extrusionShadow,
      }}
      className="group relative w-full cursor-pointer rounded-[14px] p-[1.5px] text-left transition-transform duration-150 active:scale-[0.97] hover:-translate-y-0.5"
    >
      {/* Layer 2: Brushed anodized titanium baseplate */}
      <div
        style={{
          backgroundColor: "#0c0f16",
          backgroundImage: `
            radial-gradient(125% 85% at 50% -5%, ${aura.glassTintCss} 0%, rgba(12, 15, 22, 0) 66%),
            linear-gradient(170deg, #171c27 0%, #0d1017 46%, #080a0f 100%)
          `,
          boxShadow:
            "inset 0 1px 0.5px rgba(255,255,255,0.22), inset 0 -2px 5px rgba(0,0,0,0.85)",
        }}
        className="relative overflow-hidden rounded-[12.5px] p-[4px]"
      >
        {/* Layer 3: 4 miniature machined corner standoff bolts */}
        <MiniStandoffPin positionCls="top-[6px] left-[6px]" accentHex={aura.accentHex} />
        <MiniStandoffPin positionCls="top-[6px] right-[6px]" accentHex={aura.accentHex} />
        <MiniStandoffPin positionCls="bottom-[6px] left-[6px]" accentHex={aura.accentHex} />
        <MiniStandoffPin positionCls="bottom-[6px] right-[6px]" accentHex={aura.accentHex} />

        {/* Layer 4: Elevated beveled acrylic faceplate */}
        <div
          style={{
            background:
              "linear-gradient(160deg, rgba(255,255,255,0.065) 0%, rgba(255,255,255,0.015) 45%, rgba(0,0,0,0.18) 100%)",
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.16), 0 4px 10px -4px rgba(0,0,0,0.85)",
          }}
          className="relative rounded-[9.5px] border border-white/[0.08] px-2 pt-2 pb-1.5 [@media(min-height:800px)]:px-2.5 [@media(min-height:800px)]:pt-2.5 [@media(min-height:800px)]:pb-2"
        >
          {/* Category eyebrow */}
          <p className="truncate text-center font-mono text-[6.5px] font-medium tracking-[0.13em] text-white/48 uppercase [@media(min-height:800px)]:text-[7px]">
            {award.category}
          </p>

          {/* Editorial Serif Title with italic tail */}
          <h3 className="mm-wrapped-serif mt-0.5 truncate text-center text-[14px] leading-tight text-white [@media(min-height:800px)]:text-[15.5px]">
            {lead ? `${lead} ` : ""}
            <span className="italic text-white/90">{italicTail}</span>
          </h3>

          {/* Hero Stat */}
          <div className="mt-1 flex items-baseline justify-center gap-1 [@media(min-height:800px)]:mt-1.5">
            <span className="font-mono text-[13.5px] font-bold tracking-tight text-white tabular-nums [@media(min-height:800px)]:text-[15px]">
              {award.heroStat}
            </span>
          </div>

          {/* Layer 5: Recessed engraved metal winner inlay well */}
          <div
            style={{
              background:
                "linear-gradient(180deg, rgba(5,7,11,0.92) 0%, rgba(14,18,26,0.78) 100%)",
              boxShadow:
                "inset 0 1.5px 3px rgba(0,0,0,0.95), 0 0.5px 0 rgba(255,255,255,0.12)",
            }}
            className="mt-1 flex items-center justify-center gap-1.5 rounded-[6px] border border-white/[0.06] px-1.5 py-[3px] [@media(min-height:800px)]:mt-1.5 [@media(min-height:800px)]:py-1"
          >
            <span
              aria-hidden="true"
              style={{ backgroundColor: aura.accentHex }}
              className="h-1.5 w-1.5 shrink-0 rounded-full"
            />
            <span
              style={{ color: aura.accentHex }}
              className="truncate text-[9.5px] font-semibold tracking-[0.04em] uppercase [@media(min-height:800px)]:text-[10px]"
            >
              {award.winnerName}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}

export default function BeatAwardsByWinner({
  awards,
  onRunnerFocus,
  onAdvance,
}: {
  awards: Superlative2026Award[];
  onRunnerFocus: (runnerId: string | null) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [openAwardIds, setOpenAwardIds] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<string>("all");

  const groups = useMemo<WinnerGroup[]>(() => {
    const map = new Map<string, WinnerGroup>();
    for (const aw of awards) {
      const existing = map.get(aw.winnerId);
      if (existing) {
        existing.awards.push(aw);
      } else {
        map.set(aw.winnerId, {
          runnerId: aw.winnerId,
          runnerName: aw.winnerName,
          awards: [aw],
        });
      }
    }
    return [...map.values()].sort((a, b) => {
      if (a.runnerId === "pcd" && b.runnerId !== "pcd") return -1;
      if (b.runnerId === "pcd" && a.runnerId !== "pcd") return 1;
      return b.awards.length - a.awards.length;
    });
  }, [awards]);

  const activeGroup =
    selected === "all"
      ? null
      : (groups.find((g) => g.runnerId === selected) ?? null);

  useEffect(() => {
    if (activeGroup) {
      onRunnerFocus(activeGroup.runnerId);
    } else {
      onRunnerFocus(null);
    }
  }, [activeGroup, onRunnerFocus]);

  if (groups.length === 0) return null;

  const isAllView = selected === "all";
  const activeAura = activeGroup ? getRunnerAura(activeGroup.runnerId) : null;

  // Order plaques onto 4 curated display shelves
  const shelves = useMemo(() => {
    const shelfOrder = [
      "crown_champion",
      "volume_overlord",
      "peak_week_monster",
      "iron_metronome",
      "fastest_5k",
      "fastest_10k",
      "quota_hitman",
      "second_half_closer",
    ];
    const ordered = [
      ...shelfOrder
        .map((id) => awards.find((a) => a.id === id))
        .filter((a): a is Superlative2026Award => Boolean(a)),
      ...awards.filter((a) => !shelfOrder.includes(a.id)),
    ];
    const rows: Superlative2026Award[][] = [];
    for (let i = 0; i < ordered.length; i += 2) {
      rows.push(ordered.slice(i, i + 2));
    }
    return rows;
  }, [awards]);

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden px-4 py-3 sm:px-8 sm:py-5">
      {/* ── ULTRA-DEEP OBSIDIAN BLACK + WHISPER OF PLATINUM ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse 78% 58% at 50% 42%, rgba(226, 232, 240, 0.025) 0%, rgba(2, 3, 5, 0.88) 45%, rgba(0, 0, 0, 0.99) 100%)",
        }}
      >
        {!reduceMotion && (
          <motion.div
            animate={{
              opacity: [0.18, 0.38, 0.18],
              scale: [1, 1.05, 1],
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 50% 34% at 50% 16%, rgba(226, 232, 240, 0.08) 0%, transparent 72%)",
            }}
          />
        )}
      </div>

      {/* Minimal Masthead Header */}
      <div
        data-interactive="true"
        className="relative z-10 mx-auto mt-1 mb-3 flex w-full max-w-md shrink-0 items-end justify-between border-b border-white/14 pb-2.5 [@media(min-height:740px)]:mt-3 [@media(min-height:740px)]:mb-4 [@media(min-height:740px)]:pb-3"
      >
        <div className="min-w-0">
          {isAllView ? (
            <>
              <h2 className="mm-wrapped-serif truncate text-[28px] leading-[1.02] text-white sm:text-[34px]">
                The Trophy <span className="italic text-white/85">Room</span>
              </h2>
              <p className="mt-1 font-mono text-[9.5px] font-medium tracking-[0.2em] text-white/50 uppercase">
                Season 2026 · Mileage Mafia
              </p>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              {activeAura && (
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: activeAura.accentHex }}
                  className="h-2.5 w-2.5 shrink-0 rounded-full shadow-[0_0_12px_rgba(255,255,255,0.3)]"
                />
              )}
              <div>
                <h2 className="mm-wrapped-serif truncate text-[28px] leading-[1.02] text-white sm:text-[34px]">
                  {activeGroup?.runnerName}
                </h2>
                <p className="mt-1 font-mono text-[9.5px] font-medium tracking-[0.2em] text-white/50 uppercase">
                  The Trophy Room · 2026
                </p>
              </div>
            </div>
          )}
        </div>

        {isAllView ? (
          <span
            aria-hidden="true"
            className="mm-wrapped-serif shrink-0 pl-3 text-[40px] leading-[0.82] italic text-white/25 tabular-nums sm:text-[48px]"
          >
            2026
          </span>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelected("all");
            }}
            className="shrink-0 cursor-pointer pb-1 font-mono text-[10px] font-semibold tracking-[0.2em] text-white/70 uppercase transition-colors hover:text-white"
          >
            ← Room
          </button>
        )}
      </div>

      {/* Main Content Stage — scrollable fallback so nothing ever clips into header/footer */}
      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <AnimatePresence mode="wait" initial={false}>
          {isAllView ? (
            /* ── Default Bird's-Eye View: Miniature MonolithPlaques on Brushed-Aluminum Shelves ── */
            <motion.div
              key="all-grid"
              data-interactive="true"
              initial={
                reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }
              }
              animate={{ opacity: 1, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.28, ease: motionTokens.easing.smooth }}
              className="my-auto flex w-full flex-col gap-3 py-2 [@media(min-height:800px)]:gap-4"
            >
              {shelves.map((row, rIdx) => (
                <div key={rIdx} className="relative flex flex-col">
                  {/* Row of 2 plaques seated cleanly onto the shelf surface */}
                  <div className="relative z-10 grid grid-cols-2 gap-x-3 px-2 pb-[3px] [@media(min-height:800px)]:gap-x-3.5 [@media(min-height:800px)]:px-2.5">
                    {row.map((award) => (
                      <MiniMonolithPlaque
                        key={award.id}
                        award={award}
                        onSelect={() => setSelected(award.winnerId)}
                      />
                    ))}
                  </div>

                  {/* Physical Brushed-Aluminum Display Ledge + Cool Platinum LED Under-Glow */}
                  <div aria-hidden="true" className="relative z-0 w-full">
                    {/* Top specular bevel catching gallery downlight */}
                    <div
                      className="h-[1px] w-full"
                      style={{
                        background:
                          "linear-gradient(90deg, rgba(255,255,255,0.04) 0%, rgba(226,232,240,0.42) 22%, rgba(255,255,255,0.24) 50%, rgba(226,232,240,0.42) 78%, rgba(255,255,255,0.04) 100%)",
                      }}
                    />
                    {/* Front extruded anodized aluminum lip */}
                    <div
                      className="h-[4px] w-full rounded-b-[2px]"
                      style={{
                        background:
                          "linear-gradient(180deg, #222733 0%, #10131b 55%, #07080c 100%)",
                        boxShadow:
                          "0 5px 12px -2px rgba(0, 0, 0, 0.92), 0 1px 0 rgba(226, 232, 240, 0.14)",
                      }}
                    />
                    {/* Subtle cool platinum strip glow tucked beneath the shelf */}
                    <div
                      className="mx-auto h-[5px] w-[92%]"
                      style={{
                        background:
                          "radial-gradient(ellipse 52% 100% at 50% 0%, rgba(226, 232, 240, 0.14) 0%, transparent 100%)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </motion.div>
          ) : (
            /* ── Single Winner View: Full-Size MonolithPlaque(s) ── */
            activeGroup && (
              <motion.div
                key={activeGroup.runnerId}
                data-interactive="true"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={{
                  duration: motionTokens.duration.normal,
                  ease: motionTokens.easing.smooth,
                }}
                className="flex min-h-0 flex-1 flex-col justify-center overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <div
                  onPointerDown={(e) => {
                    if (activeGroup.awards.length > 1) e.stopPropagation();
                  }}
                  onTouchStart={(e) => {
                    if (activeGroup.awards.length > 1) e.stopPropagation();
                  }}
                  className={`flex w-full snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                    activeGroup.awards.length > 1 ? "pr-4" : ""
                  }`}
                >
                  {activeGroup.awards.map((award) => {
                    const isOpen = Boolean(openAwardIds[award.id]);
                    return (
                      <div
                        key={award.id}
                        className={`shrink-0 snap-center ${
                          activeGroup.awards.length > 1
                            ? "w-[88%] sm:w-[92%]"
                            : "w-full"
                        }`}
                      >
                        <MonolithPlaque
                          award={award}
                          variant="fame"
                          recipientEyebrow="Awarded To"
                          contendersToggleLabel="Runners-up"
                          showContenders={isOpen}
                          onToggleContenders={() => {
                            setOpenAwardIds((prev) => ({
                              ...prev,
                              [award.id]: !prev[award.id],
                            }));
                            onRunnerFocus(award.winnerId);
                          }}
                          onRunnerFocus={onRunnerFocus}
                        />
                      </div>
                    );
                  })}
                </div>

                {activeGroup.awards.length > 1 && (
                  <p className="mt-1.5 w-full text-right text-[10px] font-medium tracking-[0.2em] text-white/40 uppercase">
                    Swipe for {activeGroup.awards.length} awards →
                  </p>
                )}
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>

      {/* Continue to Hall of Shame */}
      <div className="mt-2 flex shrink-0 justify-center pt-1 pb-1">
        <button
          type="button"
          onClick={onAdvance}
          className="mm-liquid-pill inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-medium tracking-[0.18em] text-white/90 uppercase transition-transform duration-150 hover:text-white active:scale-[0.97]"
        >
          <span>Hall of Shame</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
