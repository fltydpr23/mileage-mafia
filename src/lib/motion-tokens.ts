export const motionTokens = {
  duration: {
    instant: 0.08,
    fast: 0.18,
    normal: 0.28,
    slow: 0.55,
    crawl: 0.9,
  },
  easing: {
    smooth: [0.22, 1, 0.36, 1] as const,
    sharp: [0.2, 0, 0, 1] as const,
    bounce: [0.34, 1.56, 0.64, 1] as const,
    linear: [0, 0, 1, 1] as const,
  },
  distance: {
    xs: 4,
    sm: 6,
    md: 12,
    lg: 20,
    xl: 36,
  },
  scale: {
    subtle: 0.985,
    press: 0.965,
    pop: 1.015,
  },
} as const;

export const springs = {
  pill: { type: "spring" as const, stiffness: 440, damping: 36, mass: 0.8 },
  snappy: { type: "spring" as const, stiffness: 360, damping: 32 },
  gentle: { type: "spring" as const, stiffness: 160, damping: 22 },
  instant: { type: "spring" as const, stiffness: 600, damping: 38 },
  release: { type: "spring" as const, stiffness: 220, damping: 22, restDelta: 0.001 },
} as const;
