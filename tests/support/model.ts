import { GRACE_PERIOD } from "./clock";
import type { PoolStatus } from "./pools";
import { usdc } from "./tokens";

/** Smallest deposit accepted unless it is exactly what the pool still needs. */
export const MIN_CONTRIBUTION = usdc(1);

/** The error the program must return, or `null` when it must accept. */
export type Expected = string | null;

/** What Anchor returns when an instruction names a record that is gone. */
const NO_RECORD = "AccountNotInitialized";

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
  status: PoolStatus = "funding";
  contributed = 0;
  refunded = 0;
  paidOut = 0;
  /** USDC sent to the vault outside a deposit, which the program ignores. */
  stray = 0;
  /**
   * Open contribution records. A refund closes the record it pays out, and
   * a contributor can close theirs once the pool has paid out.
   */
  private readonly deposits = new Map<string, number>();

  constructor(
    readonly target: number,
    readonly deadline: number,
    readonly organizer: string,
    readonly recipient: string,
    private readonly ledger: Ledger,
  ) {}

  /** USDC the vault holds for contributors or the recipient. */
  get custody(): number {
    return this.contributed - this.refunded - this.paidOut;
  }

  /** Everything in the vault: what it owes, and what strayed into it. */
  get vaultBalance(): number {
    return this.custody + this.stray;
  }

  /** When a full pool stops being the recipient's alone to close. */
  get graceEnd(): number {
    return this.deadline + GRACE_PERIOD;
  }

  get remaining(): number {
    return this.target - this.contributed;
  }

  /** Whether the vault account must still exist. It closes once it owes nothing. */
  get vaultOpen(): boolean {
    if (this.status === "cancelled") return false;
    return (
      this.status === "funding" || this.custody > 0 || this.contributed === 0
    );
  }

  contribute(contributor: string, amount: number, now: number): Expected {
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
    if (signer !== this.recipient) return "UnauthorizedRecipient";
    if (this.status !== "funding") return "PoolNotFunding";
    if (this.contributed !== this.target) return "TargetNotReached";

    this.status = "settled";
    this.paidOut = this.contributed;
    this.ledger.move(this.recipient, this.paidOut);
    this.stray = 0;
    return null;
  }

  expire(now: number): Expected {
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
    const deposit = this.deposits.get(recordOwner);
    if (deposit === undefined) return NO_RECORD;
    if (payTo !== recordOwner) return "ContributorMismatch";
    if (this.status !== "expired") return "PoolNotExpired";

    this.deposits.delete(recordOwner);
    this.refunded += deposit;
    this.ledger.move(recordOwner, deposit);
    if (this.custody === 0) this.stray = 0;
    return null;
  }

  /** `signer` asks for the rent of the record `recordOwner` holds. */
  closeRecord(recordOwner: string, signer: string): Expected {
    if (!this.deposits.has(recordOwner)) return NO_RECORD;
    if (signer !== recordOwner) return "ContributorMismatch";
    if (this.status !== "settled") return "PoolNotSettled";

    this.deposits.delete(recordOwner);
    return null;
  }

  /** Someone sends USDC straight to the vault. Closing the vault burns it. */
  receiveStray(amount: number): void {
    this.stray += amount;
  }

  cancel(signer: string): Expected {
    if (signer !== this.organizer) return "UnauthorizedOrganizer";
    if (this.status === "cancelled") return "PoolAlreadyCancelled";
    if (this.contributed > 0) return "PoolHasContributions";

    this.status = "cancelled";
    this.stray = 0;
    return null;
  }
}
