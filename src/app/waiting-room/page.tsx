import type { Metadata } from "next";
import Link from "next/link";
import RegistrationShell from "@/components/registration/RegistrationShell";
import StepHeading from "@/components/registration/StepHeading";
import WaitingRoom from "@/components/registration/WaitingRoom";
import ShareButton from "@/components/ShareButton";
import { getRegistrationStatus } from "@/lib/registration";
import { getWaitingRoomData } from "@/lib/waitingRoom";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Waiting Room · Season 3 · Mileage Mafia",
  description: "Live Season 3 starting grid: registered runners, 2027 distance targets, 2026 stats, and personal bests.",
};

export default async function WaitingRoomPage() {
  const serverNow = Date.now();
  const status = getRegistrationStatus(serverNow);
  const data = await getWaitingRoomData().catch(() => null);

  return (
    <RegistrationShell status={status} serverNow={serverNow}>
      <StepHeading eyebrow="Season 3 / Starting Grid" focusOnMount={false}>
        Waiting <span className="reg-accent">room</span>
      </StepHeading>

      <p className="reg-copy mb-8">
        Every runner locked in for the 2027 season so far. Targets remain adjustable until registration closes on Friday, 15 January 2027.
      </p>

      <WaitingRoom initialData={data} />

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        {status !== "closed" ? (
          <Link href="/registrations-2027" className="reg-btn reg-btn-primary">
            <span>Registrations 2027</span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : null}
        <ShareButton
          title="Mileage Mafia · 2027 Starting Grid"
          text="Lock in your 2027 Mileage Mafia target on the Season 3 Starting Grid."
          label="Share Grid"
          className="!min-h-[46px] !px-6"
        />
        <Link href="/rules" className="reg-btn reg-btn-ghost">
          Club rules
        </Link>
        <Link href="/leaderboard" className="reg-btn reg-btn-ghost">
          Standings
        </Link>
      </div>
    </RegistrationShell>
  );
}

