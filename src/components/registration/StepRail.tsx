const STEPS = ["Entrant", "Target", "Rules", "Buy-in", "Confirmed"];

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
            className={`relative flex flex-col items-center justify-center gap-1 px-2 py-3 text-center ${
              state === "current" ? "!bg-[var(--reg-elevated)]" : ""
            }`}
          >
            {state === "current" ? (
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-[var(--reg-fg)]" />
            ) : null}
            <span
              className={`reg-num text-[11px] font-bold ${
                state === "todo" ? "reg-muted opacity-60" : "text-[var(--reg-fg)]"
              }`}
            >
              {state === "done" ? <span aria-hidden="true" className="mr-1 text-[var(--reg-fg)]">✓</span> : null}
              {String(n).padStart(2, "0")}
              {state === "done" ? <span className="sr-only"> (completed)</span> : null}
            </span>
            <span
              className={`sr-only sm:not-sr-only font-mono text-[10px] uppercase tracking-[0.12em] ${
                state === "todo" ? "reg-muted opacity-60" : "text-[var(--reg-fg)]"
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
