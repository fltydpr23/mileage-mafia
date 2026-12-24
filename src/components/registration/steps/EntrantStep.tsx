"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import StepHeading from "../StepHeading";
import { get2026SeedRank } from "@/lib/league2027";
import { validateDob, validatePbTime } from "@/lib/registration";

export type DobParts = {
  dd: string;
  mm: string;
  yyyy: string;
};

const EXAMPLE_NAMES = ["Kilian Jornet", "David Goggins", "Mark Dowdle", "Andreas Almgren"];

function splitPb(value: string): { h: string; m: string; s: string } {
  const clean = value.trim();
  if (!clean) return { h: "", m: "", s: "" };
  const parts = clean.split(":");
  if (parts.length === 3) {
    return { h: parts[0], m: parts[1], s: parts[2] };
  }
  if (parts.length === 2) {
    return { h: "", m: parts[0], s: parts[1] };
  }
  return { h: "", m: parts[0], s: "" };
}

function joinPb(h: string, m: string, s: string): string {
  if (!h && !m && !s) return "";
  const hNum = h ? Number(h) : 0;
  if (hNum > 0) {
    return `${hNum}:${m}:${s}`;
  }
  return `${m}:${s}`;
}

function PbDurationField({
  idPrefix,
  label,
  value,
  onChange,
  hasError,
}: {
  idPrefix: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  hasError: boolean;
}) {
  const { h, m, s } = splitPb(value);
  const onlyDigits = (v: string, maxLen: number) =>
    v.replace(/\D/g, "").slice(0, maxLen);

  return (
    <div className="col-span-2 sm:col-span-1">
      <label htmlFor={`${idPrefix}-m`} className="reg-label mb-2 block">
        {label} <span className="opacity-60">(opt.)</span>
      </label>
      <div
        role="group"
        aria-label={`${label} duration`}
        data-invalid={hasError || undefined}
        className="reg-input reg-num flex items-center justify-center gap-1 px-2"
      >
        <input
          id={`${idPrefix}-h`}
          type="text"
          inputMode="numeric"
          aria-label="Hours"
          placeholder="H"
          value={h}
          maxLength={1}
          onChange={(e) => {
            const nh = onlyDigits(e.target.value, 1);
            onChange(joinPb(nh, m, s));
            if (nh.length === 1) {
              document.getElementById(`${idPrefix}-m`)?.focus();
            }
          }}
          className="w-7 bg-transparent text-center text-white placeholder:text-neutral-600 focus:outline-none"
        />
        <span aria-hidden="true" className="text-neutral-500">
          :
        </span>
        <input
          id={`${idPrefix}-m`}
          type="text"
          inputMode="numeric"
          aria-label="Minutes"
          placeholder="MM"
          value={m}
          maxLength={2}
          onChange={(e) => {
            const nm = onlyDigits(e.target.value, 2);
            onChange(joinPb(h, nm, s));
            if (nm.length === 2) {
              document.getElementById(`${idPrefix}-s`)?.focus();
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !m) {
              document.getElementById(`${idPrefix}-h`)?.focus();
            }
          }}
          className="w-9 bg-transparent text-center text-white placeholder:text-neutral-600 focus:outline-none"
        />
        <span aria-hidden="true" className="text-neutral-500">
          :
        </span>
        <input
          id={`${idPrefix}-s`}
          type="text"
          inputMode="numeric"
          aria-label="Seconds"
          placeholder="SS"
          value={s}
          maxLength={2}
          onChange={(e) => {
            const ns = onlyDigits(e.target.value, 2);
            onChange(joinPb(h, m, ns));
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !s) {
              document.getElementById(`${idPrefix}-m`)?.focus();
            }
          }}
          className="w-9 bg-transparent text-center text-white placeholder:text-neutral-600 focus:outline-none"
        />
      </div>
    </div>
  );
}

export default function EntrantStep({
  name,
  setName,
  dob,
  setDob,
  isVeteran,
  setIsVeteran,
  pb5k,
  setPb5k,
  pb10k,
  setPb10k,
  onContinue,
  focusOnMount,
}: {
  name: string;
  setName: (v: string) => void;
  dob: DobParts;
  setDob: (v: DobParts) => void;
  isVeteran: boolean | null;
  setIsVeteran: (v: boolean) => void;
  pb5k: string;
  setPb5k: (v: string) => void;
  pb10k: string;
  setPb10k: (v: string) => void;
  onContinue: () => void;
  focusOnMount: boolean;
}) {
  const [exampleIdx, setExampleIdx] = useState(0);
  useEffect(() => {
    if (name) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(
      () => setExampleIdx((i) => (i + 1) % EXAMPLE_NAMES.length),
      2200
    );
    return () => window.clearInterval(id);
  }, [name]);

  const ddRef = useRef<HTMLInputElement>(null);
  const mmRef = useRef<HTMLInputElement>(null);
  const yyyyRef = useRef<HTMLInputElement>(null);

  const [dobError, setDobError] = useState<string | null>(null);
  const [pbError, setPbError] = useState<string | null>(null);

  const detectedSeed = name.trim() ? get2026SeedRank(name.trim()) : null;

  // Auto-select Veteran when a known 2026 roster name is typed (if unset)
  useEffect(() => {
    if (detectedSeed !== null && isVeteran === null) {
      setIsVeteran(true);
    }
  }, [detectedSeed, isVeteran, setIsVeteran]);

  const hasBasicFields =
    name.trim().length > 0 &&
    isVeteran !== null &&
    dob.dd.length > 0 &&
    dob.mm.length > 0 &&
    dob.yyyy.length === 4;

  const handleDobPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text").trim();
    const iso = pasted.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
    const dmy = pasted.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (iso) {
      e.preventDefault();
      setDob({
        dd: iso[3].padStart(2, "0"),
        mm: iso[2].padStart(2, "0"),
        yyyy: iso[1],
      });
      setDobError(null);
      yyyyRef.current?.focus();
    } else if (dmy) {
      e.preventDefault();
      setDob({
        dd: dmy[1].padStart(2, "0"),
        mm: dmy[2].padStart(2, "0"),
        yyyy: dmy[3],
      });
      setDobError(null);
      yyyyRef.current?.focus();
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || isVeteran === null) return;

    const dobCheck = validateDob(`${dob.yyyy}-${dob.mm}-${dob.dd}`);
    if (!dobCheck.ok) {
      setDobError(dobCheck.error);
      return;
    }
    setDobError(null);

    const pb5Check = validatePbTime(pb5k, "5k");
    if (!pb5Check.ok) {
      setPbError(pb5Check.error);
      return;
    }

    const pb10Check = validatePbTime(pb10k, "10k");
    if (!pb10Check.ok) {
      setPbError(pb10Check.error);
      return;
    }

    setPbError(null);
    if (pb5Check.formatted !== null) setPb5k(pb5Check.formatted);
    if (pb10Check.formatted !== null) setPb10k(pb10Check.formatted);

    onContinue();
  };

  return (
    <form onSubmit={submit} noValidate>
      <StepHeading eyebrow="01 / Entrant" focusOnMount={focusOnMount}>
        2027 <span className="reg-accent">entry</span>
      </StepHeading>

      <div className="mx-auto max-w-md space-y-6 text-left">
        {/* Runner Name */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label htmlFor="reg-name" className="reg-label block">
              Name on the leaderboard
            </label>
            {detectedSeed !== null ? (
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                  detectedSeed <= 6
                    ? "border-[#d4af37]/35 bg-[#d4af37]/12 text-[#f0d57b]"
                    : "border-[#2dd4bf]/35 bg-[#2dd4bf]/12 text-[#5eead4]"
                }`}
              >
                {detectedSeed <= 6
                  ? `Premier Seed #${detectedSeed}`
                  : `'26 Seed #${detectedSeed}`}
              </span>
            ) : null}
          </div>
          <input
            id="reg-name"
            name="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            autoComplete="nickname"
            enterKeyHint="next"
            placeholder={`e.g. ${EXAMPLE_NAMES[exampleIdx]}`}
            aria-describedby="reg-name-hint"
            className="reg-input !text-left block"
            autoFocus={!focusOnMount}
          />
          <p id="reg-name-hint" className="reg-copy !mx-0 mt-2 text-xs">
            How you will appear all year across standings, runner dossiers, and your race bib.
          </p>
        </div>

        {/* Date of Birth (Segmented DD / MM / YYYY) */}
        <div>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <label htmlFor="reg-dob-dd" className="reg-label">
              Date of birth
            </label>
            <span className="reg-label text-[10px] opacity-65">Kept private</span>
          </div>

          <div
            className="grid grid-cols-[1fr_1fr_1.4fr] gap-2.5"
            role="group"
            aria-label="Date of birth"
          >
            <input
              ref={ddRef}
              id="reg-dob-dd"
              name="dob-day"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="bday-day"
              placeholder="DD"
              maxLength={2}
              value={dob.dd}
              onPaste={handleDobPaste}
              onChange={(e) => {
                const v = e.target.value.replace(/[^0-9]/g, "").slice(0, 2);
                setDob({ ...dob, dd: v });
                if (dobError) setDobError(null);
                if (v.length === 2) mmRef.current?.focus();
              }}
              aria-label="Birth day (DD)"
              aria-invalid={Boolean(dobError)}
              className="reg-input reg-num block text-center"
            />

            <input
              ref={mmRef}
              id="reg-dob-mm"
              name="dob-month"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="bday-month"
              placeholder="MM"
              maxLength={2}
              value={dob.mm}
              onPaste={handleDobPaste}
              onChange={(e) => {
                const v = e.target.value.replace(/[^0-9]/g, "").slice(0, 2);
                setDob({ ...dob, mm: v });
                if (dobError) setDobError(null);
                if (v.length === 2) yyyyRef.current?.focus();
              }}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && dob.mm.length === 0) {
                  ddRef.current?.focus();
                }
              }}
              aria-label="Birth month (MM)"
              aria-invalid={Boolean(dobError)}
              className="reg-input reg-num block text-center"
            />

            <input
              ref={yyyyRef}
              id="reg-dob-yyyy"
              name="dob-year"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="bday-year"
              placeholder="YYYY"
              maxLength={4}
              value={dob.yyyy}
              onPaste={handleDobPaste}
              onChange={(e) => {
                const v = e.target.value.replace(/[^0-9]/g, "").slice(0, 4);
                setDob({ ...dob, yyyy: v });
                if (dobError) setDobError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Backspace" && dob.yyyy.length === 0) {
                  mmRef.current?.focus();
                }
              }}
              aria-label="Birth year (YYYY)"
              aria-invalid={Boolean(dobError)}
              className="reg-input reg-num block text-center"
            />
          </div>

          {dobError ? (
            <p role="alert" className="mt-2 font-mono text-xs font-semibold text-[var(--reg-signal)]">
              {dobError}
            </p>
          ) : null}
        </div>

        {/* Veteran vs Debutant (Concentric Segmented Selector: 16px outer = 10px inner + 6px p-1.5) */}
        <div>
          <label className="reg-label mb-2 block">
            Have you run a Mileage Mafia season before?
          </label>
          <div
            className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/[0.08] bg-black/45 p-1.5 shadow-[inset_0_2px_6px_rgba(0,0,0,0.55)]"
            role="radiogroup"
            aria-label="Participation history"
          >
            <button
              type="button"
              role="radio"
              aria-checked={isVeteran === true}
              onClick={() => setIsVeteran(true)}
              className={`flex min-h-[58px] cursor-pointer flex-col items-center justify-center rounded-[10px] px-3 py-2.5 transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.97] ${
                isVeteran === true
                  ? "bg-white text-neutral-950 shadow-[0_6px_18px_rgba(255,255,255,0.2)]"
                  : "text-neutral-400 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="font-mono text-xs font-bold uppercase tracking-[0.1em]">
                Yes · Veteran
              </span>
              <span className="mt-0.5 text-[11px] opacity-75">Returning member</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={isVeteran === false}
              onClick={() => setIsVeteran(false)}
              className={`flex min-h-[58px] cursor-pointer flex-col items-center justify-center rounded-[10px] px-3 py-2.5 transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.97] ${
                isVeteran === false
                  ? "bg-white text-neutral-950 shadow-[0_6px_18px_rgba(255,255,255,0.2)]"
                  : "text-neutral-400 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <span className="font-mono text-xs font-bold uppercase tracking-[0.1em]">
                No · Debutant
              </span>
              <span className="mt-0.5 text-[11px] opacity-75">First season</span>
            </button>
          </div>
        </div>

        {/* 2026-Only 5K & 10K Benchmarks Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="reg-label text-white">2026 Benchmarks</span>
            <span className="rounded-full border border-cyan-400/30 bg-cyan-950/35 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-cyan-200">
              2026 Only
            </span>
          </div>

          <p className="mb-4 text-xs leading-relaxed text-neutral-400">
            Enter <strong className="font-semibold text-white">only PBs clocked in 2026</strong> (1 Jan – 31 Dec 2026 on Strava or a chip-timed race). Leave blank if you didn&apos;t race one in 2026.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <PbDurationField
              idPrefix="reg-pb5k"
              label="2026 5K PB"
              value={pb5k}
              onChange={(next) => {
                setPb5k(next);
                if (pbError) setPbError(null);
              }}
              hasError={Boolean(pbError)}
            />

            <PbDurationField
              idPrefix="reg-pb10k"
              label="2026 10K PB"
              value={pb10k}
              onChange={(next) => {
                setPb10k(next);
                if (pbError) setPbError(null);
              }}
              hasError={Boolean(pbError)}
            />
          </div>

          {pbError ? (
            <p role="alert" className="mt-2.5 font-mono text-xs font-semibold text-[var(--reg-signal)]">
              {pbError}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-9 flex justify-center">
        <button
          type="submit"
          disabled={!hasBasicFields}
          className="reg-btn reg-btn-primary min-w-[220px]"
        >
          <span>Continue</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </form>
  );
}
