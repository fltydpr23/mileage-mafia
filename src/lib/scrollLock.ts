"use client";

let lockCount = 0;

/**
 * Reference-counted body scroll lock for modals and drawers.
 * Prevents overlapping overlays or rapid route transitions from capturing
 * `"hidden"` as the previous value and leaving scrolling permanently stuck.
 */
export function lockBodyScroll(): () => void {
  if (typeof document === "undefined") return () => {};
  lockCount += 1;
  document.body.style.overflow = "hidden";

  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount = Math.max(0, lockCount - 1);
    if (lockCount === 0) {
      document.body.style.overflow = "";
    }
  };
}
