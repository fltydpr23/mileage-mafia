"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import StepHeading from "../StepHeading";
import { CLUB_SHARE, ENTRY_FEE, POT_SHARE } from "@/lib/registration";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Corner({ className }: { className: string }) {
  return <span aria-hidden="true" className={`absolute h-3 w-3 border-[var(--reg-accent)] ${className}`} />;
}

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
      <StepHeading eyebrow="04 / Entry fee" focusOnMount={focusOnMount}>
        Entry <span className="reg-accent">fee</span>
      </StepHeading>

      <p className="reg-copy mb-8">
        Pay {inr(ENTRY_FEE)} by UPI to secure your place. Put your name in the payment note so we can match it.
      </p>

      <div className="reg-left mx-auto grid max-w-2xl gap-8 md:grid-cols-[260px_1fr] md:items-center">
        <div className="relative mx-auto w-full max-w-[260px] p-3">
          <Corner className="left-0 top-0 border-l-2 border-t-2" />
          <Corner className="right-0 top-0 border-r-2 border-t-2" />
          <Corner className="bottom-0 left-0 border-b-2 border-l-2" />
          <Corner className="bottom-0 right-0 border-b-2 border-r-2" />
          <div className="bg-white p-3">
            <Image
              src="/gpay-qr-2.jpeg"
              alt="UPI payment QR code for Mileage Mafia"
              width={976}
              height={1062}
              className="h-auto w-full outline outline-1 -outline-offset-1 outline-black/10"
              priority
            />
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <dl>
            <div className="flex items-baseline justify-between gap-4 py-2 reg-line-b">
              <dt className="reg-label">Prize pot</dt>
              <dd className="reg-num text-sm font-bold">{inr(POT_SHARE)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-2 reg-line-b">
              <dt className="reg-label">Hosting & upkeep</dt>
              <dd className="reg-num text-sm font-bold">{inr(CLUB_SHARE)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-3">
              <dt className="reg-label">Total due</dt>
              <dd className="reg-num text-2xl font-bold">{inr(ENTRY_FEE)}</dd>
            </div>
          </dl>

          <div>
            <p className="reg-label mb-2">Payment note</p>
            <div className="flex items-center gap-3">
              <code className="reg-num flex-1 break-all border border-[var(--reg-field)] bg-[var(--reg-surface)] px-3 py-3 text-sm">{note}</code>
              <button type="button" onClick={copy} className="reg-chip">
                Copy
              </button>
            </div>
            <p role="status" className="reg-label mt-2 min-h-[1.4em] text-[var(--reg-accent)]">
              {copied ? "Copied" : ""}
            </p>
          </div>
        </div>
      </div>

      {error ? (
        <p role="alert" className="mx-auto mt-8 max-w-xl border border-[var(--reg-accent)] bg-[var(--reg-surface)] p-4 text-sm font-bold">
          {error}
        </p>
      ) : null}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onBack} disabled={submitting} className="reg-btn reg-btn-ghost">
          Back
        </button>
        <button type="button" onClick={onSubmit} disabled={submitting} className="reg-btn reg-btn-primary">
          {submitting ? "Saving…" : "Submit entry"}
        </button>
      </div>
    </div>
  );
}

