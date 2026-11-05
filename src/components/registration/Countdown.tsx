"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { REGISTRATION_CLOSES_AT, formatClosingDate, getTimeLeft } from "@/lib/registration";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Ticks once a second toward the cutoff. Starts from the server's clock so the
 * first render matches the server HTML, then follows the server-relative offset
 * so a wrong device clock can't change the deadline. Not a live region: a
 * per-second announcement would be hostile, so the date is plain text for
 * screen readers.
 */
export default function Countdown({ serverNow }: { serverNow: number }) {
  const router = useRouter();
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const offset = serverNow - Date.now();
    const id = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(id);
  }, [serverNow]);

  const t = getTimeLeft(now);
  const done = t.days + t.hours + t.minutes + t.seconds === 0;

  useEffect(() => {
    if (done) router.refresh();
  }, [done, router]);

  const cells: [string, number][] = [
    ["Days", t.days],
    ["Hrs", t.hours],
    ["Min", t.minutes],
    ["Sec", t.seconds],
  ];

  return (
    <time dateTime={REGISTRATION_CLOSES_AT} className="block">
      <span className="sr-only">Registration closes {formatClosingDate()}</span>
      <span aria-hidden="true" className="reg-row-grid grid-cols-4">
        {cells.map(([label, value]) => (
          <span key={label} className="flex flex-col items-center justify-center gap-1 px-3 py-4 text-center sm:py-5">
            <span className="reg-scoreboard text-3xl font-black leading-none sm:text-4xl">{pad(value)}</span>
            <span className="reg-label">{label}</span>
          </span>
        ))}
      </span>
    </time>
  );
}

