"use client";

import { useSyncExternalStore } from "react";

/** Swipe hints show until the user has swiped this many times (across all /2026 sections). */
const MAX_HINTED_SWIPES = 2;

let swipes = 0;
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function noteSwipe() {
  swipes += 1;
  listeners.forEach((l) => l());
}

/** True while the "Swipe" cue should still be shown. */
export function useSwipeHint(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => swipes < MAX_HINTED_SWIPES,
    () => true
  );
}
