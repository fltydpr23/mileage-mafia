import { Big_Shoulders, Geist, Geist_Mono } from "next/font/google";

/** Variable Swiss neo-grotesk (100–900) for tight 900-weight 247/SAYSKY headlines & crisp body copy. */
export const sansFont = Geist({
  subsets: ["latin"],
  variable: "--font-reg-sans",
  display: "swap",
});

/** Tall, compressed athletic numerals for marathon bibs, countdowns, and target distances. */
export const numeralFont = Big_Shoulders({
  subsets: ["latin"],
  weight: ["800", "900"],
  variable: "--font-reg-numeral",
  display: "swap",
  adjustFontFallback: false,
});

/** Utilitarian garment-label monospace strictly for telemetry tags, splits, dates, and times. */
export const monoFont = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-reg-mono",
  display: "swap",
});

export const regFontVariables = `${sansFont.variable} ${numeralFont.variable} ${monoFont.variable}`;
