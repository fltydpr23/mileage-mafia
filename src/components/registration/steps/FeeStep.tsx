"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import StepHeading from "../StepHeading";
import { CLUB_SHARE, ENTRY_FEE, POT_SHARE } from "@/lib/registration";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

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

      <div className="reg-left mx-auto grid max-w-2xl gap-8 md:grid-cols-[248px_1fr] md:items-center">
        <div className="mx-auto w-full max-w-[248px] border border-[var(--reg-field)] bg-[var(--reg-surface)] p-3">
          <div className="bg-white p-2.5">
            <Image
              src="/gpay-qr-2.jpeg"
              alt="UPI payment QR code for Mileage Mafia"
              width={976}
              height={1062}
              className="h-auto w-full outline outline-1 -outline-offset-1 outline-black/10"
              priority
            />
          </div>
          <p className="reg-label mt-2.5 text-center text-[10px]">Scan with any UPI app</p>
        </div>

        <div className="flex flex-col gap-6">
          <dl>
            <div className="flex items-baseline justify-between gap-4 py-2.5 reg-line-b">
              <dt className="reg-label">Prize pot</dt>
              <dd className="reg-num text-sm font-bold text-[var(--reg-fg)]">{inr(POT_SHARE)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-2.5 reg-line-b">
              <dt className="reg-label">Hosting & upkeep</dt>
              <dd className="reg-num text-sm font-bold text-[var(--reg-fg)]">{inr(CLUB_SHARE)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="reg-label text-[var(--reg-fg)]">Total buy-in</dt>
              <dd className="reg-num text-2xl font-bold text-[var(--reg-fg)]">{inr(ENTRY_FEE)}</dd>
            </div>
          </dl>

          <div>
            <p className="reg-label mb-2">Required UPI note</p>
            <div className="flex items-center gap-2.5">
              <code className="reg-num flex-1 break-all border border-[var(--reg-field)] bg-[var(--reg-surface)] px-3.5 py-3 text-sm text-[var(--reg-fg)]">
                {note}
              </code>
              <button type="button" onClick={copy} className="reg-chip min-h-[46px]">
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mx-auto mt-8 max-w-xl border border-[var(--reg-signal)] bg-[var(--reg-surface)] p-4 font-mono text-xs font-semibold text-[var(--reg-fg)]"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onBack} disabled={submitting} className="reg-btn reg-btn-ghost">
          Back
        </button>
        <button type="button" onClick={onSubmit} disabled={submitting} className="reg-btn reg-btn-primary">
          {submitting ? "Recording…" : "Submit entry"}
        </button>
      </div>
    </div>
  );
}
