import { type Pool, type PoolPhase, poolPhase } from "./program/pool";

/** Pools that need someone to act come first; closed pools go last. */
const PHASE_ORDER: Record<PoolPhase, number> = {
  full: 0,
  overdue: 1,
  open: 2,
  settled: 3,
  expired: 3,
  cancelled: 3,
};

/** Sorts pools by how urgently they need attention, then by deadline. */
export function byUrgency(now: number) {
  return (a: Pool, b: Pool): number => {
    const order =
      PHASE_ORDER[poolPhase(a, now)] - PHASE_ORDER[poolPhase(b, now)];
    return order !== 0 ? order : a.deadline - b.deadline;
  };
}
