import type { BN, IdlAccounts } from "@coral-xyz/anchor";
import type { PublicKey } from "@solana/web3.js";
import type { Paypulse } from "./idl/paypulse";

type PoolAccount = IdlAccounts<Paypulse>["pool"];
type ContributionRecordAccount = IdlAccounts<Paypulse>["contributionRecord"];

/** What the program stores. */
export type PoolStatus = "funding" | "settled" | "expired";

/**
 * What a person can do with a pool right now. `funding` splits into three:
 * still collecting, full and waiting on the recipient, or past its deadline
 * and waiting for someone to mark it expired.
 */
export type PoolPhase = "open" | "full" | "overdue" | "settled" | "expired";

/** Longest title the program stores, in UTF-8 bytes (`MAX_TITLE_LEN`). */
export const MAX_TITLE_BYTES = 64;

export interface Pool {
  address: PublicKey;
  /** What the pool is for, as the organizer named it. */
  title: string;
  organizer: PublicKey;
  recipient: PublicKey;
  mint: PublicKey;
  /** Base units. */
  target: bigint;
  /** Base units contributed so far. */
  raised: bigint;
  /** Unix seconds on the validator's clock. */
  deadline: number;
  status: PoolStatus;
}

export interface Contribution {
  pool: PublicKey;
  contributor: PublicKey;
  /** Base units this wallet has put in. */
  amount: bigint;
  refunded: boolean;
}

export function toPool(address: PublicKey, account: PoolAccount): Pool {
  return {
    address,
    title: account.title,
    organizer: account.organizer,
    recipient: account.recipient,
    mint: account.usdcMint,
    target: toBigInt(account.targetAmount),
    raised: toBigInt(account.totalContributed),
    deadline: account.deadline.toNumber(),
    status: Object.keys(account.status)[0] as PoolStatus,
  };
}

export function toContribution(
  account: ContributionRecordAccount,
): Contribution {
  return {
    pool: account.pool,
    contributor: account.contributor,
    amount: toBigInt(account.amount),
    refunded: account.refunded,
  };
}

export function poolPhase(
  pool: Pick<Pool, "status" | "raised" | "target" | "deadline">,
  now: number,
): PoolPhase {
  if (pool.status !== "funding") return pool.status;
  if (pool.raised >= pool.target) return "full";
  return now >= pool.deadline ? "overdue" : "open";
}

export function remaining(pool: Pick<Pool, "raised" | "target">): bigint {
  return pool.target - pool.raised;
}

/** What `contribution` can still take back from an expired pool. */
export function refundable(contribution: Contribution | undefined): bigint {
  if (!contribution || contribution.refunded) return 0n;
  return contribution.amount;
}

function toBigInt(value: BN): bigint {
  return BigInt(value.toString());
}
