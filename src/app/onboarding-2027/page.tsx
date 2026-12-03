import type { Metadata } from "next";
import ClosedNotice from "@/components/registration/ClosedNotice";
import RegistrationFlow from "@/components/registration/RegistrationFlow";
import { getRegistrationStatus } from "@/lib/registration";

// Must be dynamic: otherwise open/closed would be frozen at build time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "2027 entry · Mileage Mafia",
  description: "Register for the 2027 Mileage Mafia season. Registration closes Friday, 15 January 2027.",
};

export default function Onboarding2027Page() {
  const serverNow = Date.now();
  const status = getRegistrationStatus(serverNow);

  if (status === "closed") return <ClosedNotice serverNow={serverNow} />;
  return <RegistrationFlow status={status} serverNow={serverNow} />;
}
