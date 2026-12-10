import type { PublicKey } from "@solana/web3.js";
import {
  type Contribution,
  type Pool,
  type PoolPhase,
  refundable,
} from "./pool";

/**
 * The one thing the person looking at a pool can do next. Each role sees only
 * its own action; everyone else is told what the pool is waiting for.
 */
export type NextStep =
  | { kind: "contribute" }
  | { kind: "settle" }
  | { kind: "expire" }
  | { kind: "refund"; amount: bigint }
  | { kind: "wait"; message: string };

export function nextStep(
  pool: Pool,
  phase: PoolPhase,
  viewer: PublicKey | null,
  own: Contribution | undefined,
): NextStep {
  switch (phase) {
    case "open":
      return viewer
        ? { kind: "contribute" }
        : wait("Connect a wallet to put money into this pool.");

    case "full":
      if (viewer?.equals(pool.recipient)) return { kind: "settle" };
      return wait(
        viewer
          ? "The pool is full. It is waiting for the recipient to collect it."
          : "The pool is full. The recipient can connect their wallet to collect it.",
      );

    case "overdue":
      return viewer
        ? { kind: "expire" }
        : wait(
            "The deadline passed before the pool filled. Connect a wallet to open refunds.",
          );

    case "settled":
      return wait("This pool was paid out to the recipient and is closed.");

    case "expired": {
      const amount = refundable(own);
      if (amount > 0n) return { kind: "refund", amount };
      return wait(
        own
          ? "You have taken your money back. This pool is closed."
          : "This pool expired. Everyone who paid in can take their money back.",
      );
    }
  }
}

function wait(message: string): NextStep {
  return { kind: "wait", message };
}
