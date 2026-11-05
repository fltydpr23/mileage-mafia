import { Azeret_Mono, Big_Shoulders, Unbounded } from "next/font/google";

/** Macro display face for architectural step titles (basement.studio neo-brutalist wide grotesk). */
export const displayFont = Unbounded({
  subsets: ["latin"],
  weight: ["800", "900"],
  variable: "--font-reg-display",
  display: "swap",
});

/** Tall, compressed race-timing & marathon bib numerals. */
export const numeralFont = Big_Shoulders({
  subsets: ["latin"],
  weight: ["800", "900"],
  variable: "--font-reg-numeral",
  display: "swap",
});

/** Industrial punch-card monospace for telemetry labels, inputs, and rules. */
export const monoFont = Azeret_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-reg-mono",
  display: "swap",
});

export const regFontVariables = `${displayFont.variable} ${numeralFont.variable} ${monoFont.variable}`;


