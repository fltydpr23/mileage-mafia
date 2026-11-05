import { useSyncExternalStore } from "react";

const WIDE = "(min-width: 1280px)";
const REDUCED = "(prefers-reduced-motion: reduce)";

const BIT_WIDE = 1;
const BIT_REDUCED = 2;
const BIT_WEBGL = 4;

let webglProbe: boolean | undefined;
function hasWebGL() {
  if (webglProbe === undefined) {
    try {
      const c = document.createElement("canvas");
      webglProbe = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      webglProbe = false;
    }
  }
  return webglProbe;
}

function subscribe(onChange: () => void) {
  const queries = [window.matchMedia(WIDE), window.matchMedia(REDUCED)];
  queries.forEach((q) => q.addEventListener("change", onChange));
  return () => queries.forEach((q) => q.removeEventListener("change", onChange));
}

// A primitive bitmask keeps the snapshot referentially stable between reads.
function getSnapshot() {
  return (
    (window.matchMedia(WIDE).matches ? BIT_WIDE : 0) |
    (window.matchMedia(REDUCED).matches ? BIT_REDUCED : 0) |
    (hasWebGL() ? BIT_WEBGL : 0)
  );
}

/**
 * Whether to mount the 3D bib at all. Only on wide screens with WebGL, so
 * phones and laptops that can't use it never download three.js.
 */
export function useStage3D() {
  const bits = useSyncExternalStore(subscribe, getSnapshot, () => 0);
  return {
    enabled: (bits & BIT_WIDE) !== 0 && (bits & BIT_WEBGL) !== 0,
    reduced: (bits & BIT_REDUCED) !== 0,
  };
}

