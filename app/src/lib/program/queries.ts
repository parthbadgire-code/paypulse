import type { PublicKey } from "@solana/web3.js";
import type { PaypulseProgram } from "./client";
import { type Contribution, type Pool, toContribution, toPool } from "./pool";

const DISCRIMINATOR = 8;
const PUBKEY = 32;

const RECORD_POOL_OFFSET = DISCRIMINATOR;
const RECORD_CONTRIBUTOR_OFFSET = DISCRIMINATOR + PUBKEY;

function matches(offset: number, key: PublicKey) {
  return { memcmp: { offset, bytes: key.toBase58() } };
}

/**
 * Every pool worth listing. A cancelled pool keeps its account, so that its
 * link still says what happened, but nobody needs to find it again.
 */
export async function fetchPools(program: PaypulseProgram): Promise<Pool[]> {
  const accounts = await program.account.pool.all();
  return accounts
    .map(({ publicKey, account }) => toPool(publicKey, account))
    .filter((pool) => pool.status !== "cancelled");
}

export async function fetchPool(
  program: PaypulseProgram,
  address: PublicKey,
): Promise<Pool | null> {
  const account = await program.account.pool.fetchNullable(address);
  return account ? toPool(address, account) : null;
}

/** The deposits `pool` still holds. */
export async function fetchContributions(
  program: PaypulseProgram,
  pool: PublicKey,
): Promise<Contribution[]> {
  const accounts = await program.account.contributionRecord.all([
    matches(RECORD_POOL_OFFSET, pool),
  ]);
  return accounts.map(({ account }) => toContribution(account));
}

/** Every deposit of `contributor` that a pool still holds. */
export async function fetchContributionsBy(
  program: PaypulseProgram,
  contributor: PublicKey,
): Promise<Contribution[]> {
  const accounts = await program.account.contributionRecord.all([
    matches(RECORD_CONTRIBUTOR_OFFSET, contributor),
  ]);
  return accounts.map(({ account }) => toContribution(account));
}
