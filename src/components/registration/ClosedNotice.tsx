import Link from "next/link";
import RegistrationShell from "./RegistrationShell";
import StepHeading from "./StepHeading";

export default function ClosedNotice({ serverNow }: { serverNow: number }) {
  return (
    <RegistrationShell status="closed" serverNow={serverNow} showCountdown={false}>
      <StepHeading eyebrow="Registration" focusOnMount={false}>
        Registration <span className="reg-accent">closed</span>
      </StepHeading>

      <p className="reg-copy mb-8">
        Entries for the 2027 season closed on Friday, 15 January 2027.
      </p>

      <Link href="/leaderboard" className="reg-btn">
        View the leaderboard
      </Link>
    </RegistrationShell>
  );
}

