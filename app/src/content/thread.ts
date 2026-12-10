import type { PoolPhase } from "@/lib/program/pool";

type Side = "in" | "out";

interface StepBase {
  id: string;
  /** The pool's phase from this step onward. */
  phase?: PoolPhase;
}

/** One beat of a scripted example conversation. */
export type ThreadStep = StepBase &
  (
    | {
        kind: "message";
        author: string;
        side?: Side;
        text: string;
        meta?: string;
      }
    | { kind: "pool"; author: string; side?: Side }
    | { kind: "deposit"; author: string; side?: Side; amount: bigint }
    | { kind: "refund"; author: string; side?: Side; amount: bigint }
    | { kind: "note"; tone?: "neutral" | "settled" | "expired"; text: string }
  );

/** The pool an example conversation is about. */
export interface ExamplePool {
  title: string;
  target: bigint;
  recipient: string;
  deadline: string;
}

/** What the pool looks like once the first `visible` steps have happened. */
export function poolStateAt(steps: ThreadStep[], visible: number) {
  const seen = steps.slice(0, visible);
  return {
    phase: seen.findLast((step) => step.phase)?.phase ?? ("open" as PoolPhase),
    shares: seen.flatMap((step) =>
      step.kind === "deposit" ? [step.amount] : [],
    ),
  };
}
