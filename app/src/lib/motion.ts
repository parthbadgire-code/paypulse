/**
 * One tempo for the whole interface. Every animated thing lands on a beat or a
 * fraction of one, which is what makes separate pieces feel like one rhythm.
 */
export const BEAT = 0.6;

export const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

/** A message bubble arriving in a thread. */
export const BUBBLE_SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 30,
  mass: 0.8,
} as const;

/** Amounts and bars settling into a new value. */
export const VALUE_SPRING = {
  type: "spring",
  stiffness: 120,
  damping: 22,
} as const;
