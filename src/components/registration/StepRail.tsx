const STEPS = ["Entrant", "Target", "Rules", "Buy-in", "Confirmed"];

export default function StepRail({
  current,
  onSelectStep,
}: {
  current: number;
  onSelectStep?: (step: number) => void;
}) {
  const progressPct = Math.min(100, Math.max(0, (current / STEPS.length) * 100));

  return (
    <div className="relative border-b border-white/[0.08] bg-black/30">
      {/* Continuous top progress filament */}
      <div aria-hidden="true" className="h-[2px] w-full bg-white/[0.05]">
        <div
          className="h-full bg-gradient-to-r from-cyan-400 via-cyan-200 to-white transition-[width] duration-500 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <ol className="grid grid-cols-5 gap-1 p-1.5 sm:p-2" aria-label="Registration progress">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const state = n < current ? "done" : n === current ? "current" : "todo";
          const canJumpBack = state === "done" && current < 5 && Boolean(onSelectStep);

          const inner = (
            <>
              <span
                className={`inline-flex items-center justify-center gap-1 font-mono text-[11px] font-bold tabular-nums ${
                  state === "current"
                    ? "text-white"
                    : state === "done"
                    ? "text-emerald-300"
                    : "text-neutral-500"
                }`}
              >
                {state === "done" ? (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-400/15 text-[10px] text-emerald-300"
                  >
                    ✓
                  </span>
                ) : null}
                <span>{String(n).padStart(2, "0")}</span>
                {state === "done" ? <span className="sr-only"> (completed)</span> : null}
              </span>
              <span
                className={`sr-only sm:not-sr-only font-mono text-[10px] uppercase tracking-[0.12em] ${
                  state === "current"
                    ? "font-bold text-white"
                    : state === "done"
                    ? "text-neutral-300"
                    : "text-neutral-500"
                }`}
              >
                {label}
              </span>
            </>
          );

          return (
            <li
              key={label}
              aria-current={state === "current" ? "step" : undefined}
              className="flex"
            >
              {canJumpBack ? (
                <button
                  type="button"
                  onClick={() => onSelectStep?.(n)}
                  className="flex w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2 text-center transition-[background-color,transform] duration-150 hover:bg-white/[0.06] active:scale-[0.96]"
                  title={`Return to step ${n}: ${label}`}
                >
                  {inner}
                </button>
              ) : (
                <div
                  className={`flex w-full flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-2 text-center transition-colors duration-200 ${
                    state === "current"
                      ? "bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_0_0_1px_rgba(255,255,255,0.08)]"
                      : ""
                  }`}
                >
                  {inner}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
