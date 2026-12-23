import { normalizeRunnerName, resolveCanonicalId } from "@/lib/league2027";

export type RunnerAuraTheme = {
  /** Normalized 0..1 RGB tuple sent to the WebGL Liquid Chrome shader */
  shaderRgb: [number, number, number];
  /** Primary UI highlight hex */
  accentHex: string;
  /** Soft translucent glass tint CSS rgba */
  glassTintCss: string;
  /** Specular border tint CSS rgba */
  borderTintCss: string;
};

const HOUSE_BLUE: RunnerAuraTheme = {
  shaderRgb: [0.14, 0.56, 1.0],
  accentHex: "#60a5fa",
  glassTintCss: "rgba(37, 99, 235, 0.22)",
  borderTintCss: "rgba(96, 165, 250, 0.52)",
};

const HOUSE_GOLD: RunnerAuraTheme = {
  shaderRgb: [1.0, 0.76, 0.14],
  accentHex: "#facc15",
  glassTintCss: "rgba(234, 179, 8, 0.22)",
  borderTintCss: "rgba(250, 204, 21, 0.52)",
};

const HOUSE_GREEN: RunnerAuraTheme = {
  shaderRgb: [0.1, 0.9, 0.48],
  accentHex: "#34d399",
  glassTintCss: "rgba(16, 185, 129, 0.22)",
  borderTintCss: "rgba(52, 211, 153, 0.52)",
};

const HOUSE_RED: RunnerAuraTheme = {
  shaderRgb: [0.98, 0.2, 0.26],
  accentHex: "#f87171",
  glassTintCss: "rgba(225, 29, 72, 0.22)",
  borderTintCss: "rgba(248, 113, 113, 0.52)",
};

const DEFAULT_AURA: RunnerAuraTheme = {
  shaderRgb: [0.42, 0.68, 0.98],
  accentHex: "#93c5fd",
  glassTintCss: "rgba(147, 197, 253, 0.14)",
  borderTintCss: "rgba(191, 219, 254, 0.36)",
};

const BLUE_IDS = new Set(["pcd", "kushal", "kaushal", "boba", "sai", "amit", "amith"]);
const GOLD_IDS = new Set(["rishi", "kumar", "kumaran", "loaf", "lof", "l\u014df"]);
const GREEN_IDS = new Set(["bhat", "bhatt", "butt", "sanjay", "sd", "raja"]);
const RED_IDS = new Set(["adhi"]);

export function hasKnownHouseAura(
  runnerIdOrName: string | null | undefined
): boolean {
  const raw = normalizeRunnerName(runnerIdOrName ?? "");
  if (!raw) return false;
  const id = resolveCanonicalId(raw);
  return (
    BLUE_IDS.has(id) ||
    BLUE_IDS.has(raw) ||
    GOLD_IDS.has(id) ||
    GOLD_IDS.has(raw) ||
    GREEN_IDS.has(id) ||
    GREEN_IDS.has(raw) ||
    RED_IDS.has(id) ||
    RED_IDS.has(raw)
  );
}

/**
 * Resolves a runner's signature background & glass color across /2026:
 * - Blue:  PCD, Kushal (Kaushal), Boba, Sai, Amit
 * - Gold:  Rishi, Kumar
 * - Green: Bhat, Sanjay, SD, Raja
 * - Red:   Adhi
 */
export function getRunnerAura(
  runnerIdOrName: string | null | undefined
): RunnerAuraTheme {
  const raw = normalizeRunnerName(runnerIdOrName ?? "");
  const id = resolveCanonicalId(raw);

  if (BLUE_IDS.has(id) || BLUE_IDS.has(raw)) return HOUSE_BLUE;
  if (GOLD_IDS.has(id) || GOLD_IDS.has(raw)) return HOUSE_GOLD;
  if (GREEN_IDS.has(id) || GREEN_IDS.has(raw)) return HOUSE_GREEN;
  if (RED_IDS.has(id) || RED_IDS.has(raw)) return HOUSE_RED;

  return DEFAULT_AURA;
}
