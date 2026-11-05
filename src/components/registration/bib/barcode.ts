/** Deterministic, dependency-free helpers for the bib's barcode strip. */

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * `count` bar/gap widths in the range 1..4 units, derived only from `seed`.
 * Same seed, same bars: the barcode never flickers between redraws.
 */
export function barPattern(seed: string, count = 48): number[] {
  let x = hashString(seed) || 1;
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    out.push(1 + (x % 4));
  }
  return out;
}

