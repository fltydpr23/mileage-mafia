import { barPattern } from "./barcode";

/** Texture size. 3:4 portrait, drawn once at high resolution and mip-mapped by three. */
export const BIB_W = 1024;
export const BIB_H = 1365;

export type BibData = {
  name: string;
  pledge: number;
  entryNo: number | null;
};

export type BibFonts = {
  /** CSS font-family value for the macro numeral/display face (from next/font). */
  display: string;
  /** CSS font-family value for the garment-spec mono face. */
  mono: string;
};

const BG = "#f2f0ec"; // Chalk Tyvek stock
const FG = "#0c0c0c"; // Matte carbon ink
const MUTED = "#66645e"; // Stone spec ink
const SIGNAL = "#dc2626"; // 1% surgical crimson confirmation rule
const PAD = 72;

function setSpacing(ctx: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in ctx) {
    (ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`;
  }
}

function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fonts: BibFonts,
  align: CanvasTextAlign = "center",
  color: string = MUTED
) {
  ctx.font = `700 22px ${fonts.mono}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  setSpacing(ctx, 3.5);
  ctx.fillText(text.toUpperCase(), x, y);
  setSpacing(ctx, 0);
}

/** Largest size in [min, start] (step 4) at which `text` fits `max`; truncates if even `min` is too wide. */
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  family: string,
  weight: number,
  max: number,
  start: number,
  min: number
): { text: string; size: number } {
  let size = start;
  for (; size > min; size -= 4) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= max) return { text, size };
  }
  ctx.font = `${weight} ${min}px ${family}`;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return { text: t === text ? text : `${t}…`, size: min };
}

function pinHole(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.beginPath();
  ctx.arc(x, y, 16, 0, Math.PI * 2);
  ctx.fillStyle = "#0c0c0c";
  ctx.fill();
  ctx.strokeStyle = "rgba(12,12,12,0.28)";
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function drawBib(ctx: CanvasRenderingContext2D, d: BibData, f: BibFonts) {
  const W = BIB_W;
  const H = BIB_H;
  const cx = W / 2;
  const assigned = d.entryNo != null;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);

  // Top woven garment-label band (Matte Carbon with Chalk Ink — 247 / SAYSKY style)
  ctx.fillStyle = FG;
  ctx.fillRect(0, 0, W, 138);
  ctx.fillStyle = assigned ? SIGNAL : "rgba(12,12,12,0.22)";
  ctx.fillRect(0, 138, W, assigned ? 6 : 2);

  ctx.fillStyle = BG;
  ctx.font = `700 28px ${f.mono}`;
  ctx.textBaseline = "middle";
  setSpacing(ctx, 3.5);
  ctx.textAlign = "left";
  ctx.fillText("MILEAGE MAFIA ®", PAD, 70);
  ctx.textAlign = "right";
  ctx.fillText("S03 // 2027", W - PAD, 70);
  setSpacing(ctx, 0);

  // Outer hairline border
  ctx.strokeStyle = FG;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, W - 6, H - 6);

  pinHole(ctx, 58, 196);
  pinHole(ctx, W - 58, 196);
  pinHole(ctx, 58, H - 58);
  pinHole(ctx, W - 58, H - 58);

  // Entry number: crisp architectural outline until assigned
  label(ctx, "Starting Bib", cx, 232, f);
  ctx.font = `900 364px ${f.display}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  setSpacing(ctx, -6);
  const numText = assigned ? String(d.entryNo).padStart(3, "0") : "000";
  if (assigned) {
    ctx.fillStyle = FG;
    ctx.fillText(numText, cx, 426);
  } else {
    ctx.strokeStyle = "rgba(12,12,12,0.32)";
    ctx.lineWidth = 4;
    ctx.strokeText(numText, cx, 426);
  }
  setSpacing(ctx, 0);
  label(
    ctx,
    assigned ? "Entry Locked" : "Assigned on submit",
    cx,
    602,
    f,
    "center",
    assigned ? SIGNAL : MUTED
  );

  // Structural divider
  ctx.fillStyle = "rgba(12,12,12,0.18)";
  ctx.fillRect(PAD, 650, W - PAD * 2, 2);

  // Runner name
  label(ctx, "Entrant", cx, 706, f);
  const hasName = d.name.trim().length > 0;
  const shown = fitText(
    ctx,
    (hasName ? d.name.trim() : "Runner Name").toUpperCase(),
    f.display,
    900,
    W - PAD * 2,
    136,
    56
  );
  ctx.font = `900 ${shown.size}px ${f.display}`;
  ctx.fillStyle = hasName ? FG : "rgba(12,12,12,0.24)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  setSpacing(ctx, -1);
  ctx.fillText(shown.text, cx, 800);
  setSpacing(ctx, 0);

  // Structural divider
  ctx.fillStyle = "rgba(12,12,12,0.18)";
  ctx.fillRect(PAD, 880, W - PAD * 2, 2);

  // Yearly target (monochrome carbon ink)
  label(ctx, "2027 Distance Pledge", cx, 936, f);
  ctx.font = `900 118px ${f.display}`;
  ctx.fillStyle = d.pledge > 0 ? FG : "rgba(12,12,12,0.24)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  setSpacing(ctx, -2);
  ctx.fillText(d.pledge > 0 ? `${d.pledge.toLocaleString("en-IN")} KM` : "— KM", cx, 1024);
  setSpacing(ctx, 0);

  // Barcode: seeded by the entry itself, stable across redraws
  const bars = barPattern(`${d.name.trim().toLowerCase()}|${d.pledge}|${d.entryNo ?? "x"}`);
  const totalUnits = bars.reduce((s, w) => s + w, 0);
  const unit = Math.min(6, (W - PAD * 2) / totalUnits);
  let x = cx - (totalUnits * unit) / 2;
  ctx.fillStyle = FG;
  bars.forEach((w, i) => {
    if (i % 2 === 0) ctx.fillRect(x, 1112, w * unit, 92);
    x += w * unit;
  });

  // Garment-spec footer
  label(ctx, "52 Weeks · Cutoff 08.01.2027", cx, H - 62, f);
}
