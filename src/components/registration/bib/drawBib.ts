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
  /** CSS font-family value for the macro face (from next/font). */
  display: string;
  /** CSS font-family value for the data face. */
  mono: string;
};

const BG = "#eae6df";
const FG = "#111210";
const MUTED = "#5c5952";
const ACCENT = "#ff4d00";
const PAD = 72;

function setSpacing(ctx: CanvasRenderingContext2D, px: number) {
  // ctx.letterSpacing is missing in older browsers; the bib still reads fine without it.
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
  align: CanvasTextAlign = "center"
) {
  ctx.font = `700 24px ${fonts.mono}`;
  ctx.fillStyle = MUTED;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  setSpacing(ctx, 3);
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
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.fillStyle = "#111210";
  ctx.fill();
  ctx.strokeStyle = "rgba(17,18,16,0.35)";
  ctx.lineWidth = 4;
  ctx.stroke();
}

export function drawBib(ctx: CanvasRenderingContext2D, d: BibData, f: BibFonts) {
  const W = BIB_W;
  const H = BIB_H;
  const cx = W / 2;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);

  // top band (International Safety Orange with carbon ink)
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, 0, W, 136);
  ctx.fillStyle = FG;
  ctx.fillRect(0, 136, W, 4);

  ctx.fillStyle = FG;
  ctx.font = `700 32px ${f.mono}`;
  ctx.textBaseline = "middle";
  setSpacing(ctx, 3);
  ctx.textAlign = "left";
  ctx.fillText("MILEAGE MAFIA ®", PAD, 68);
  ctx.textAlign = "right";
  ctx.fillText("SEASON 03", W - PAD, 68);
  setSpacing(ctx, 0);

  // outer border
  ctx.strokeStyle = FG;
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, W - 6, H - 6);

  pinHole(ctx, 60, 196);
  pinHole(ctx, W - 60, 196);
  pinHole(ctx, 60, H - 60);
  pinHole(ctx, W - 60, H - 60);

  // entry number: outlined until it is actually assigned
  const assigned = d.entryNo != null;
  label(ctx, "Entry no.", cx, 232, f);
  ctx.font = `900 360px ${f.display}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  setSpacing(ctx, -6);
  const numText = assigned ? String(d.entryNo).padStart(3, "0") : "000";
  if (assigned) {
    ctx.fillStyle = FG;
    ctx.fillText(numText, cx, 424);
  } else {
    ctx.strokeStyle = "rgba(17,18,16,0.38)";
    ctx.lineWidth = 4;
    ctx.strokeText(numText, cx, 424);
  }
  setSpacing(ctx, 0);
  label(ctx, assigned ? "Confirmed" : "Assigned on submit", cx, 600, f);

  // divider
  ctx.fillStyle = "rgba(17,18,16,0.22)";
  ctx.fillRect(PAD, 650, W - PAD * 2, 3);

  // runner
  label(ctx, "Runner", cx, 706, f);
  const hasName = d.name.trim().length > 0;
  const shown = fitText(ctx, (hasName ? d.name.trim() : "Your name").toUpperCase(), f.display, 900, W - PAD * 2, 136, 56);
  ctx.font = `900 ${shown.size}px ${f.display}`;
  ctx.fillStyle = hasName ? FG : "rgba(17,18,16,0.28)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  setSpacing(ctx, -1);
  ctx.fillText(shown.text, cx, 800);
  setSpacing(ctx, 0);

  // divider
  ctx.fillStyle = "rgba(17,18,16,0.22)";
  ctx.fillRect(PAD, 880, W - PAD * 2, 3);

  // target
  label(ctx, "Yearly target", cx, 936, f);
  ctx.font = `900 116px ${f.display}`;
  ctx.fillStyle = d.pledge > 0 ? ACCENT : "rgba(17,18,16,0.28)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  setSpacing(ctx, -2);
  ctx.fillText(d.pledge > 0 ? `${d.pledge.toLocaleString("en-IN")} KM` : "— KM", cx, 1024);
  setSpacing(ctx, 0);

  // barcode: seeded by the entry itself, so it is stable between redraws
  const bars = barPattern(`${d.name.trim().toLowerCase()}|${d.pledge}|${d.entryNo ?? "x"}`);
  const totalUnits = bars.reduce((s, w) => s + w, 0);
  const unit = Math.min(6, (W - PAD * 2) / totalUnits);
  let x = cx - (totalUnits * unit) / 2;
  ctx.fillStyle = FG;
  bars.forEach((w, i) => {
    if (i % 2 === 0) ctx.fillRect(x, 1112, w * unit, 96);
    x += w * unit;
  });

  // footer
  label(ctx, "Registration closes 8 Jan 2027", cx, H - 64, f);
}

