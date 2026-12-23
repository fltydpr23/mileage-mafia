/**
 * 52-week mileage bars rendered as inline SVG with explicit pixel geometry,
 * so heights never depend on CSS percentage-height resolution inside flex
 * containers (which can collapse on some mobile browsers).
 */
export default function WeeklyBars({
  weeklyKms,
  weeks,
  weeklyTarget,
  accentHex,
  height = 40,
  highlightTarget = false,
  highlightWeek,
  className = "",
}: {
  weeklyKms: readonly number[];
  weeks: number;
  weeklyTarget: number;
  accentHex: string;
  height?: number;
  highlightTarget?: boolean;
  /** 1-indexed week number to spotlight (e.g. peak week). */
  highlightWeek?: number;
  className?: string;
}) {
  const count = Math.max(1, Math.min(52, weeks));
  const slice = Array.from({ length: count }, (_, i) => weeklyKms[i] ?? 0);
  const peak = Math.max(1, ...slice);
  const W = 520;
  const gap = 2;
  const barW = (W - gap * (count - 1)) / count;
  const minBar = 3;

  return (
    <svg
      viewBox={`0 0 ${W} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block w-full ${className}`}
      style={{ height }}
    >
      {slice.map((km, i) => {
        const zero = km <= 0.01;
        const h = zero ? 2 : Math.max(minBar, (km / peak) * (height - 2));
        const hit = highlightTarget && weeklyTarget > 0 && km >= weeklyTarget;
        const isSpotlight = highlightWeek !== undefined && i + 1 === highlightWeek;
        const isDimmed = highlightWeek !== undefined && !isSpotlight;
        return (
          <rect
            key={i}
            x={i * (barW + gap)}
            y={height - h}
            width={barW}
            height={h}
            rx={1.5}
            fill={
              isSpotlight
                ? "#f5d77a"
                : zero
                ? "rgba(255,255,255,0.14)"
                : hit || !highlightTarget
                ? accentHex
                : "rgba(255,255,255,0.52)"
            }
            fillOpacity={
              isSpotlight
                ? 1
                : isDimmed
                ? zero
                  ? 0.45
                  : 0.25
                : zero
                ? 1
                : highlightTarget
                ? 1
                : 0.5 + (km / peak) * 0.5
            }
          />
        );
      })}
    </svg>
  );
}
