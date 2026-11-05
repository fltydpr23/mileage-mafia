const STEPS = ["Entrant", "Target", "Rules", "Entry fee", "Confirmed"];

export default function StepRail({ current }: { current: number }) {
  return (
    <ol className="reg-row-grid grid-cols-5" aria-label="Registration progress">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "current" : "todo";
        return (
          <li
            key={label}
            aria-current={state === "current" ? "step" : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 px-2 py-3.5 text-center ${
              state === "current" ? "!bg-[var(--reg-elevated)]" : ""
            }`}
          >
            {state === "current" ? (
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-[var(--reg-accent)]" />
            ) : null}
            <span className={`reg-num text-xs font-bold ${state === "todo" ? "reg-muted" : ""}`}>
              {state === "done" ? <span aria-hidden="true" className="text-[var(--reg-accent)]">■ </span> : null}
              {String(n).padStart(2, "0")}
              {state === "done" ? <span className="sr-only"> (done)</span> : null}
            </span>
            <span
              className={`sr-only sm:not-sr-only text-[11px] uppercase tracking-[0.08em] ${
                state === "todo" ? "reg-muted" : ""
              }`}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

