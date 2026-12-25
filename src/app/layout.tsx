import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

import { AudioProvider } from "@/components/AudioProvider";
import AudioRoot from "@/components/AudioRoot";
import Link from "next/link";
// import NowPlaying from "@/components/NowPlaying";

const geistSans = Geist({
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Mileage Mafia · Premier League & Challengers League",
  description:
    "Mileage Mafia running syndicate: Premier League vs Challengers League standings, 4-month splits, streaks, bounties, and Runner Dossiers.",
  openGraph: {
    title: "Mileage Mafia · Premier League & Challengers League",
    description:
      "Track live Premier League & Challengers League mileage standings, Points, streaks, and Runner Dossiers.",
    type: "website",
    siteName: "Mileage Mafia",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mileage Mafia · Syndicate Standings",
    description:
      "Premier League vs Challengers League running club standings, streaks, and payouts.",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover" as const,
  themeColor: "#0a0a0a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full bg-neutral-950">
      <body className={`${geistSans.className} ${geistMono.variable} antialiased bg-neutral-950 text-white min-h-screen`}>
        <AudioRoot>{children}</AudioRoot>
        <Analytics />
      </body>
    </html>
  );
}
