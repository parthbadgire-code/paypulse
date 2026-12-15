import type { PublicKey } from "@solana/web3.js";
import {
  type Contribution,
  collectionWindowOver,
  type Pool,
  type PoolPhase,
} from "./pool";

/**
 * The one thing the person looking at a pool can do next. Each role sees only
 * its own action; everyone else is told what the pool is waiting for.
 */
export type NextStep =
  | { kind: "contribute" }
  | { kind: "settle" }
  /**
   * Close the pool and send back what it holds. `uncollected`: the pool is
   * full but its recipient never came for it.
   */
  | { kind: "expire"; uncollected: boolean; contributions: Contribution[] }
  /** Take back the viewer's own deposit. */
  | { kind: "refund"; contribution: Contribution }
  /** Send back the deposits other people still have in the pool. */
  | { kind: "refundAll"; contributions: Contribution[] }
  /** Take back the SOL the viewer's record cost, once the pool has paid out. */
  | { kind: "closeRecord" }
  | { kind: "wait"; message: string };

interface Situation {
  phase: PoolPhase;
  /** Unix seconds on the validator's clock. */
  now: number;
  viewer: PublicKey | null;
  /** Whether the viewer is in the pool's group or holds an invite to it. */
  canPayIn: boolean;
  /** The deposits the pool still holds. */
  contributions: Contribution[];
}

export function nextStep(
  pool: Pool,
  { phase, now, viewer, canPayIn, contributions }: Situation,
): NextStep {
  const own = contributions.find((entry) => viewer?.equals(entry.contributor));

  switch (phase) {
    case "open":
      if (!viewer) return wait("Connect a wallet to put money into this pool.");
      return canPayIn
        ? { kind: "contribute" }
        : wait(
            "Only members of this group can pay in. Ask someone in it for the invite link.",
          );

    case "full":
      if (viewer?.equals(pool.recipient)) return { kind: "settle" };
      if (collectionWindowOver(pool, now)) {
        return viewer
          ? { kind: "expire", uncollected: true, contributions }
          : wait(
              "The recipient has not collected this pool. Connect a wallet to open refunds.",
            );
      }
      return wait(
        viewer
          ? "The pool is full. It is waiting for the recipient to collect it. If it is still uncollected 7 days after the deadline, anyone can open refunds."
          : "The pool is full. The recipient can connect their wallet to collect it.",
      );

    case "overdue":
      return viewer
        ? { kind: "expire", uncollected: false, contributions }
        : wait(
            "The deadline passed before the pool filled. Connect a wallet to open refunds.",
          );

    case "settled":
      return own
        ? { kind: "closeRecord" }
        : wait("This pool was paid out to the recipient and is closed.");

    case "expired": {
      if (own) return { kind: "refund", contribution: own };
      if (contributions.length === 0) {
        return wait(
          pool.raised > 0n
            ? "Everyone has their money back. This pool is closed."
            : "This pool expired with nothing in it.",
        );
      }
      return viewer
        ? { kind: "refundAll", contributions }
        : wait(
            "This pool expired. Connect a wallet to send everyone their money back.",
          );
    }

    case "cancelled":
      return wait(
        "The organizer cancelled this pool before anyone paid in. It cannot be reopened.",
      );
  }
}

function wait(message: string): NextStep {
  return { kind: "wait", message };
}
