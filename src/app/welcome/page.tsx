import type { Metadata } from "next";
import { redirect } from "next/navigation";
import WelcomeSplitPortal from "@/components/welcome/WelcomeSplitPortal";
import { getRegistrationStatus } from "@/lib/registration";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mileage Mafia · 2026 Wrapped & 2027 Registration",
  description:
    "Dive into Mileage Mafia's 2026 Season Wrapped or lock in your 2027 Season 3 distance target before 15 January 2027.",
};

export default function WelcomePage() {
  const serverNow = Date.now();
  if (getRegistrationStatus(serverNow) === "closed") {
    redirect("/");
  }

  return <WelcomeSplitPortal serverNow={serverNow} />;
}
