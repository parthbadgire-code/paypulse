import { GRACE_PERIOD } from "./clock";
import type { PoolStatus } from "./pools";
import { usdc } from "./tokens";

/** Smallest deposit accepted unless it is exactly what the pool still needs. */
export const MIN_CONTRIBUTION = usdc(1);

/** The error the program must return, or `null` when it must accept. */
export type Expected = string | null;

/** A cancelled pool no longer exists on chain. */
export type ModelStatus = PoolStatus | "cancelled";

/** What Anchor returns when an instruction names an account that is gone. */
const GONE = "AccountNotInitialized";

/** USDC balance every wallet should hold, keyed by wallet address. */
export class Ledger {
  private readonly balances = new Map<string, number>();

  set(wallet: string, balance: number): void {
    this.balances.set(wallet, balance);
  }

  balanceOf(wallet: string): number {
    return this.balances.get(wallet) ?? 0;
  }

  move(wallet: string, delta: number): void {
    this.set(wallet, this.balanceOf(wallet) + delta);
  }
}

/**
 * Reference implementation of one pool, written from the specification.
 *
 * Each method takes the same inputs as the matching instruction, returns the
 * outcome the program must produce, and applies the effect when it accepts.
 * Checks run in the same order as on chain so the expected error is exact.
 */
export class PoolModel {
  status: ModelStatus = "funding";
  contributed = 0;
  refunded = 0;
  paidOut = 0;
  /** Open contribution records. A refund closes the record it pays out. */
  private readonly deposits = new Map<string, number>();

  constructor(
    readonly target: number,
    readonly deadline: number,
    readonly organizer: string,
    readonly recipient: string,
    private readonly ledger: Ledger,
  ) {}

  /** USDC the vault must hold. */
  get custody(): number {
    return this.contributed - this.refunded - this.paidOut;
  }

  /** When a full pool stops being the recipient's alone to close. */
  get graceEnd(): number {
    return this.deadline + GRACE_PERIOD;
  }

  get remaining(): number {
    return this.target - this.contributed;
  }

  /** Whether the vault account must still exist. It closes once emptied. */
  get vaultOpen(): boolean {
    if (this.status === "cancelled") return false;
    return (
      this.status === "funding" || this.custody > 0 || this.contributed === 0
    );
  }

  contribute(contributor: string, amount: number, now: number): Expected {
    if (this.status === "cancelled") return GONE;
    if (amount === 0) return "ZeroContributionAmount";
    if (this.status !== "funding") return "PoolNotFunding";
    if (now >= this.deadline) return "PoolDeadlinePassed";
    if (amount > this.remaining) return "ContributionExceedsTarget";
    if (amount < MIN_CONTRIBUTION && amount !== this.remaining) {
      return "ContributionBelowMinimum";
    }

    this.deposits.set(
      contributor,
      (this.deposits.get(contributor) ?? 0) + amount,
    );
    this.contributed += amount;
    this.ledger.move(contributor, -amount);
    return null;
  }

  settle(signer: string): Expected {
    if (this.status === "cancelled") return GONE;
    if (signer !== this.recipient) return "UnauthorizedRecipient";
    if (this.status !== "funding") return "PoolNotFunding";
    if (this.contributed !== this.target) return "TargetNotReached";

    this.status = "settled";
    this.paidOut = this.contributed;
    this.ledger.move(this.recipient, this.paidOut);
    return null;
  }

  expire(now: number): Expected {
    if (this.status === "cancelled") return GONE;
    if (this.status !== "funding") return "PoolNotFunding";
    if (now < this.deadline) return "DeadlineNotReached";
    if (this.contributed === this.target && now < this.graceEnd) {
      return "GracePeriodNotOver";
    }

    this.status = "expired";
    return null;
  }

  /**
   * Anyone can send a refund, so the sender is not an input. What matters is
   * whose record it is and which wallet the transaction names to be paid.
   */
  refund(recordOwner: string, payTo: string): Expected {
    if (this.status === "cancelled") return GONE;
    const deposit = this.deposits.get(recordOwner);
    if (deposit === undefined) return GONE;
    if (payTo !== recordOwner) return "ContributorMismatch";
    if (this.status !== "expired") return "PoolNotExpired";

    this.deposits.delete(recordOwner);
    this.refunded += deposit;
    this.ledger.move(recordOwner, deposit);
    return null;
  }

  cancel(signer: string): Expected {
    if (this.status === "cancelled") return GONE;
    if (signer !== this.organizer) return "UnauthorizedOrganizer";
    if (this.contributed > 0) return "PoolHasContributions";

    this.status = "cancelled";
    return null;
  }
}
