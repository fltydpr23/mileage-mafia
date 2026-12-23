"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import RegistrationShell from "./RegistrationShell";
import StageBoundary from "./StageBoundary";
import StartLights, { LIGHTS_TOTAL_MS } from "./StartLights";
import StepRail from "./StepRail";
import { useStage3D } from "./useStage3D";
import EntrantStep, { type DobParts } from "./steps/EntrantStep";
import TargetStep from "./steps/TargetStep";
import RulesStep from "./steps/RulesStep";
import FeeStep from "./steps/FeeStep";
import ConfirmedStep, { type EntryResult } from "./steps/ConfirmedStep";
import {
  MAX_PLEDGE_KM,
  MIN_PLEDGE_KM,
  RULES,
  type RegistrationStatus,
} from "@/lib/registration";

// three.js and the scene load only when the stage is actually mounted (wide screens with WebGL).
const BibScene = dynamic(() => import("./bib/BibScene"), { ssr: false });

const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_IN: [number, number, number, number] = [0.4, 0, 1, 1];

const stepMotion = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE_OUT } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.18, ease: EASE_IN } },
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function RegistrationFlow({
  status,
  serverNow,
}: {
  status: RegistrationStatus;
  serverNow: number;
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const stage = useStage3D();

  const [step, setStep] = useState(1);
  const [navigated, setNavigated] = useState(false);
  const [name, setName] = useState("");
  const [dob, setDob] = useState<DobParts>({ dd: "", mm: "", yyyy: "" });
  const [isVeteran, setIsVeteran] = useState<boolean | null>(null);
  const [pb5k, setPb5k] = useState("");
  const [pb10k, setPb10k] = useState("");
  const [pledge, setPledge] = useState(String(MIN_PLEDGE_KM));

  // Pre-fill 2027 distance if runner tapped "Lock in X km" from /2026 Target Guide
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("pledge");
    const parsed = raw ? parseInt(raw, 10) : NaN;
    if (
      Number.isFinite(parsed) &&
      parsed >= MIN_PLEDGE_KM &&
      parsed <= MAX_PLEDGE_KM
    ) {
      setPledge(String(parsed));
    }
  }, []);
  const [accepted, setAccepted] = useState<boolean[]>(() => RULES.map(() => false));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [entry, setEntry] = useState<EntryResult | null>(null);
  const [lights, setLights] = useState<null | "counting" | "out">(null);

  const pledgeValue = parseInt(pledge, 10) || 0;

  const go = (n: number) => {
    setNavigated(true);
    setStep(n);
  };

  const toggleRule = (i: number) =>
    setAccepted((prev) => prev.map((v, idx) => (idx === i ? !v : v)));

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    setLights("counting");

    try {
      const dobString = `${dob.yyyy}-${dob.mm}-${dob.dd}`;
      const [res] = await Promise.all([
        fetch("/api/onboarding-2027", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            dob: dobString,
            pledge: pledgeValue,
            acceptedRules: accepted.filter(Boolean).length,
            isVeteran: isVeteran ?? false,
            pb5k: pb5k.trim(),
            pb10k: pb10k.trim(),
          }),
        }),
        wait(reduceMotion ? 0 : LIGHTS_TOTAL_MS),
      ]);
      const data = await res.json().catch(() => ({}));

      if (res.status === 403) {
        router.refresh();
      }
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Unable to save your entry. Check your connection and try again.");
      }

      setEntry(data.entry as EntryResult);
      setLights("out");
      await wait(reduceMotion ? 0 : 360);
      setLights(null);
      go(5);
    } catch (e) {
      setLights(null);
      setError(
        e instanceof Error && e.message
          ? e.message
          : "Unable to save your entry. Check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <RegistrationShell
        status={status}
        serverNow={serverNow}
        summary={{ name, pledge: pledgeValue, isVeteran }}
        stepRail={
          <StepRail
            current={step}
            onSelectStep={(n) => {
              if (n < step && step < 5 && !submitting) go(n);
            }}
          />
        }
        stage3d={stage.enabled}
        stepIndex={step - 1}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={lights ? "lights" : step} {...stepMotion}>
            {lights ? (
              <StartLights status={lights} instant={Boolean(reduceMotion)} />
            ) : (
              <>
                {step === 1 && (
                  <EntrantStep
                    name={name}
                    setName={setName}
                    dob={dob}
                    setDob={setDob}
                    isVeteran={isVeteran}
                    setIsVeteran={setIsVeteran}
                    pb5k={pb5k}
                    setPb5k={setPb5k}
                    pb10k={pb10k}
                    setPb10k={setPb10k}
                    onContinue={() => go(2)}
                    focusOnMount={navigated}
                  />
                )}
                {step === 2 && (
                  <TargetStep
                    pledge={pledge}
                    setPledge={setPledge}
                    onBack={() => go(1)}
                    onContinue={() => go(3)}
                    focusOnMount={navigated}
                  />
                )}
                {step === 3 && (
                  <RulesStep
                    accepted={accepted}
                    toggle={toggleRule}
                    serverNow={serverNow}
                    onBack={() => go(2)}
                    onContinue={() => go(4)}
                    focusOnMount={navigated}
                  />
                )}
                {step === 4 && (
                  <FeeStep
                    name={name}
                    submitting={submitting}
                    error={error}
                    onBack={() => go(3)}
                    onSubmit={submit}
                    focusOnMount={navigated}
                  />
                )}
                {step === 5 && entry && <ConfirmedStep entry={entry} focusOnMount={navigated} />}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </RegistrationShell>

      {stage.enabled ? (
        <StageBoundary>
          <BibScene
            data={{ name, pledge: pledgeValue, entryNo: entry?.entryNo ?? null }}
            reduced={stage.reduced}
            celebrate={step === 5}
          />
        </StageBoundary>
      ) : null}
    </MotionConfig>
  );
}
