"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import StepHeading from "../StepHeading";
import { CLUB_SHARE, ENTRY_FEE, POT_SHARE } from "@/lib/registration";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const UPI_ID = process.env.NEXT_PUBLIC_UPI_ID ?? "adhityan.rajendran97@okicici";
const UPI_PAYEE = "Mileage Mafia";

function upiQuery(note: string) {
  const p = new URLSearchParams({
    pa: UPI_ID,
    pn: UPI_PAYEE,
    am: String(ENTRY_FEE),
    cu: "INR",
    tn: note,
  });
  return p.toString();
}

const APP_LINKS = [
  { label: "GPay", build: (q: string) => `gpay://upi/pay?${q}` },
  { label: "PhonePe", build: (q: string) => `phonepe://pay?${q}` },
  { label: "Paytm", build: (q: string) => `paytmmp://pay?${q}` },
  { label: "Other UPI app", build: (q: string) => `upi://pay?${q}` },
] as const;

export default function FeeStep({
  name,
  submitting,
  error,
  onBack,
  onSubmit,
  focusOnMount,
}: {
  name: string;
  submitting: boolean;
  error: string | null;
  onBack: () => void;
  onSubmit: () => void;
  focusOnMount: boolean;
}) {
  const note = `${name.trim()} 2027`;
  const [copied, setCopied] = useState(false);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(id);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(note);
      setCopied(true);
    } catch {
      /* clipboard blocked: the note is visible on screen to type by hand */
    }
  };

  return (
    <div>
      <StepHeading eyebrow="04 / Buy-in" focusOnMount={focusOnMount}>
        Entry <span className="reg-accent">fee</span>
      </StepHeading>

      <p className="reg-copy mb-8">
        Pay {inr(ENTRY_FEE)} via UPI to lock your spot on the 2027 grid. Add your payment note below so we can verify your transfer.
      </p>

      <div className="reg-left mx-auto grid max-w-2xl gap-6 md:grid-cols-[264px_1fr] md:items-start">
        {/* Concentric QR Housing (20px outer = 12px inner + 12px p-3) */}
        <div className="mx-auto w-full max-w-[290px] rounded-[20px] border border-white/[0.1] bg-black/45 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_18px_40px_-12px_rgba(0,0,0,0.75)] md:max-w-[264px]">
          <button
            type="button"
            onClick={() => setRevealed(true)}
            disabled={revealed}
            aria-label={revealed ? "UPI payment QR code" : "Reveal UPI payment QR code"}
            className="relative block w-full cursor-pointer overflow-hidden rounded-xl bg-white p-2.5 text-left transition-transform duration-150 active:scale-[0.98] disabled:cursor-default disabled:active:scale-100"
          >
            <Image
              src="/gpay-qr-clean.png"
              alt={revealed ? "UPI payment QR code for Mileage Mafia" : ""}
              width={976}
              height={905}
              className="h-auto w-full rounded-lg outline outline-1 -outline-offset-1 outline-black/10"
              style={{
                filter: revealed ? "none" : "blur(18px)",
                transform: revealed ? "scale(1)" : "scale(1.04)",
                transition:
                  "filter 450ms cubic-bezier(0.2,0,0,1), transform 450ms cubic-bezier(0.2,0,0,1)",
              }}
              priority
            />
            <span
              className="absolute inset-0 flex items-center justify-center"
              style={{
                opacity: revealed ? 0 : 1,
                pointerEvents: "none",
                transition: "opacity 250ms ease-out",
              }}
            >
              <span className="rounded-full bg-black/85 px-4 py-2 text-xs font-semibold text-white shadow-lg">
                Tap to reveal QR
              </span>
            </span>
          </button>

          <p className="reg-label mt-2.5 text-center text-[10px]">Scan with any UPI app</p>

          <a
            href="/gpay-qr-clean.png"
            download="mileage-mafia-upi-qr.png"
            className="reg-chip mt-3 flex min-h-[42px] w-full items-center justify-center"
          >
            Download QR
          </a>

          <p className="reg-label mb-2 mt-4 text-center text-[10px]">Or pay in your app</p>
          <div className="grid grid-cols-2 gap-2">
            {APP_LINKS.map((app) => (
              <a
                key={app.label}
                href={app.build(upiQuery(note))}
                className="reg-chip flex min-h-[42px] items-center justify-center text-center"
              >
                {app.label}
              </a>
            ))}
          </div>
          <p className="mt-2 text-center text-[10px] text-neutral-500">
            App buttons work on your phone.
          </p>
        </div>

        {/* Elevated Fee Breakdown & Payment Note Card */}
        <div className="flex flex-col gap-5 rounded-[20px] border border-white/[0.09] bg-white/[0.025] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] sm:p-6">
          <dl>
            <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.07] py-2.5">
              <dt className="reg-label">Base finisher pot</dt>
              <dd className="reg-num text-sm font-bold text-emerald-300">{inr(POT_SHARE)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.07] py-2.5">
              <dt className="reg-label">Hosting &amp; upkeep</dt>
              <dd className="reg-num text-sm font-bold text-neutral-300">{inr(CLUB_SHARE)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 pt-3.5">
              <dt className="reg-label text-white">Total buy-in</dt>
              <dd className="reg-num text-2xl font-bold text-white">{inr(ENTRY_FEE)}</dd>
            </div>
          </dl>

          <div>
            <p className="reg-label mb-2">Required UPI note</p>
            <div className="flex items-center gap-2.5">
              <code className="reg-num min-w-0 flex-1 break-all rounded-xl border border-white/[0.11] bg-black/55 px-3.5 py-3 text-sm text-white shadow-[inset_0_2px_5px_rgba(0,0,0,0.5)]">
                {note}
              </code>
              <button type="button" onClick={copy} className="reg-chip min-h-[46px] shrink-0">
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mx-auto mt-8 max-w-xl rounded-xl border border-[var(--reg-signal)] bg-black/60 p-4 font-mono text-xs font-semibold text-white"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={submitting}
          className="reg-btn reg-btn-ghost"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={submitting}
          className="reg-btn reg-btn-primary min-w-[230px]"
        >
          <span>{submitting ? "Recording…" : "Lock In 2027 Entry"}</span>
          {!submitting ? <span aria-hidden="true">→</span> : null}
        </button>
      </div>
    </div>
  );
}
