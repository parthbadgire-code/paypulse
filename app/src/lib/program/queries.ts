import type { PublicKey } from "@solana/web3.js";
import type { PaypulseProgram } from "./client";
import { type Contribution, type Pool, toContribution, toPool } from "./pool";

const DISCRIMINATOR = 8;
const PUBKEY = 32;

/** `Pool.usdc_mint` follows the discriminator, organizer and recipient. */
const POOL_MINT_OFFSET = DISCRIMINATOR + PUBKEY + PUBKEY;
const RECORD_POOL_OFFSET = DISCRIMINATOR;
const RECORD_CONTRIBUTOR_OFFSET = DISCRIMINATOR + PUBKEY;

function matches(offset: number, key: PublicKey) {
  return { memcmp: { offset, bytes: key.toBase58() } };
}

/** Every pool denominated in `mint`. */
export async function fetchPools(
  program: PaypulseProgram,
  mint: PublicKey,
): Promise<Pool[]> {
  const accounts = await program.account.pool.all([
    matches(POOL_MINT_OFFSET, mint),
  ]);
  return accounts.map(({ publicKey, account }) => toPool(publicKey, account));
}

export async function fetchPool(
  program: PaypulseProgram,
  address: PublicKey,
): Promise<Pool | null> {
  const account = await program.account.pool.fetchNullable(address);
  return account ? toPool(address, account) : null;
}

/** Everyone who has put money into `pool`. */
export async function fetchContributions(
  program: PaypulseProgram,
  pool: PublicKey,
): Promise<Contribution[]> {
  const accounts = await program.account.contributionRecord.all([
    matches(RECORD_POOL_OFFSET, pool),
  ]);
  return accounts.map(({ account }) => toContribution(account));
}

/** Every pool `contributor` has put money into. */
export async function fetchContributionsBy(
  program: PaypulseProgram,
  contributor: PublicKey,
): Promise<Contribution[]> {
  const accounts = await program.account.contributionRecord.all([
    matches(RECORD_CONTRIBUTOR_OFFSET, contributor),
  ]);
  return accounts.map(({ account }) => toContribution(account));
}
