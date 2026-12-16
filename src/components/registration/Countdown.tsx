"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { REGISTRATION_CLOSES_AT, formatClosingDate, getTimeLeft } from "@/lib/registration";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Ticks once a second toward the cutoff inside 4 recessed physical digit wells.
 * Starts from the server's clock so first render matches server HTML, then tracks
 * the server-relative offset so a wrong device clock cannot shift the deadline.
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

  const cells: [string, number, boolean][] = [
    ["Days", t.days, false],
    ["Hours", t.hours, false],
    ["Mins", t.minutes, false],
    ["Secs", t.seconds, true],
  ];

  return (
    <time dateTime={REGISTRATION_CLOSES_AT} className="block px-3 pb-3 pt-2.5 sm:px-4 sm:pb-3.5">
      <span className="sr-only">Registration closes {formatClosingDate()}</span>
      <span aria-hidden="true" className="grid grid-cols-4 gap-2 sm:gap-3">
        {cells.map(([label, value, isSeconds]) => (
          <span
            key={label}
            className="reg-chrono-well relative flex flex-col items-center justify-center gap-1.5 px-2 py-3.5 text-center sm:py-4"
          >
            <span
              className={`reg-scoreboard text-3xl font-black leading-none sm:text-[2.5rem] ${
                isSeconds ? "text-cyan-200" : "text-white"
              }`}
            >
              {pad(value)}
            </span>
            <span
              className={`font-mono text-[9.5px] font-bold uppercase tracking-[0.2em] ${
                isSeconds ? "text-cyan-300/80" : "text-neutral-400"
              }`}
            >
              {label}
            </span>
          </span>
        ))}
      </span>
    </time>
  );
}
