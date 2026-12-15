import type { BN, IdlAccounts } from "@coral-xyz/anchor";
import type { PublicKey } from "@solana/web3.js";
import type { Paypulse } from "./idl/paypulse";

type PoolAccount = IdlAccounts<Paypulse>["pool"];
type ContributionRecordAccount = IdlAccounts<Paypulse>["contributionRecord"];

/** What the program stores. */
export type PoolStatus = "funding" | "settled" | "expired" | "cancelled";

/**
 * What a person can do with a pool right now. `funding` splits into three:
 * still collecting, full and waiting on the recipient, or past its deadline
 * and waiting for someone to mark it expired.
 */
export type PoolPhase =
  "open" | "full" | "overdue" | "settled" | "expired" | "cancelled";

/** Longest title the program stores, in UTF-8 bytes (`MAX_TITLE_LEN`). */
export const MAX_TITLE_BYTES = 64;

/** Longest note a deposit can carry, in UTF-8 bytes (`MAX_NOTE_LEN`). */
export const MAX_NOTE_BYTES = 80;

/** Smallest deposit in base units, unless it completes the pool (`MIN_CONTRIBUTION`). */
export const MIN_CONTRIBUTION = 1_000_000n;

/**
 * Seconds after the deadline in which only the recipient can close a full
 * pool (`SETTLEMENT_GRACE_PERIOD`). After that anyone can open refunds.
 */
export const SETTLEMENT_GRACE_PERIOD = 7 * 24 * 60 * 60;

export interface Pool {
  address: PublicKey;
  /** The group it was opened in. Only its members can contribute. */
  group: PublicKey;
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

/**
 * A deposit still held by a pool. The program closes the record when it pays
 * the deposit back, so a refunded contribution is simply no longer listed.
 */
export interface Contribution {
  pool: PublicKey;
  contributor: PublicKey;
  /** Base units this wallet has put in. */
  amount: bigint;
}

export function toPool(address: PublicKey, account: PoolAccount): Pool {
  return {
    address,
    group: account.group,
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

/** Whether a full pool has gone uncollected long enough for anyone to expire it. */
export function collectionWindowOver(
  pool: Pick<Pool, "deadline">,
  now: number,
): boolean {
  return now >= pool.deadline + SETTLEMENT_GRACE_PERIOD;
}

function toBigInt(value: BN): bigint {
  return BigInt(value.toString());
}
