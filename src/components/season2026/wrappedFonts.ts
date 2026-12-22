import { Geist_Mono, Instrument_Serif, Space_Grotesk } from "next/font/google";

/** High-contrast editorial display serif (normal + italic) for expressive Wrapped titles. */
export const wrappedSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-wrapped-serif",
  display: "swap",
});

/** Crisp geometric display sans for monumental runner names, numbers, and modern glass UI. */
export const wrappedSans = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-wrapped-sans",
  display: "swap",
});

/** Clean tabular monospace for micro-labels and week indices. */
export const wrappedMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-wrapped-mono",
  display: "swap",
});

export const wrappedFontVariables = `${wrappedSerif.variable} ${wrappedSans.variable} ${wrappedMono.variable}`;
