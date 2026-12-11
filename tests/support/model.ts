import { GRACE_PERIOD } from "./clock";
import type { PoolStatus } from "./pools";
import { usdc } from "./tokens";

/** Smallest deposit accepted unless it is exactly what the pool still needs. */
export const MIN_CONTRIBUTION = usdc(1);

/** The error the program must return, or `null` when it must accept. */
export type Expected = string | null;

interface Deposit {
  amount: number;
  refunded: boolean;
}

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
  private readonly deposits = new Map<string, Deposit>();

  constructor(
    readonly target: number,
    readonly deadline: number,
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

  contribute(contributor: string, amount: number, now: number): Expected {
    if (amount === 0) return "ZeroContributionAmount";
    if (this.status !== "funding") return "PoolNotFunding";
    if (now >= this.deadline) return "PoolDeadlinePassed";
    if (amount > this.remaining) return "ContributionExceedsTarget";
    if (amount < MIN_CONTRIBUTION && amount !== this.remaining) {
      return "ContributionBelowMinimum";
    }

    const deposit = this.deposits.get(contributor) ?? {
      amount: 0,
      refunded: false,
    };
    deposit.amount += amount;
    this.deposits.set(contributor, deposit);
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

  refund(signer: string, recordOwner: string): Expected {
    const deposit = this.deposits.get(recordOwner);
    if (!deposit) return "AccountNotInitialized";
    if (signer !== recordOwner) return "UnauthorizedContributor";
    if (this.status !== "expired") return "PoolNotExpired";
    if (deposit.refunded) return "NothingToRefund";

    deposit.refunded = true;
    this.refunded += deposit.amount;
    this.ledger.move(signer, deposit.amount);
    return null;
  }
}
