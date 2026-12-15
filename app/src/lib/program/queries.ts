import type { PublicKey } from "@solana/web3.js";
import type { PaypulseProgram } from "./client";
import { type Group, toGroup } from "./group";
import { findMember } from "./pda";
import { type Contribution, type Pool, toContribution, toPool } from "./pool";

const DISCRIMINATOR = 8;
const PUBKEY = 32;

/** Size of a pool account. Skips any left from before pools had a group. */
const POOL_SIZE = 247;

const MEMBER_GROUP_OFFSET = DISCRIMINATOR;
const MEMBER_WALLET_OFFSET = DISCRIMINATOR + PUBKEY;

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
  const accounts = await program.account.pool.all([{ dataSize: POOL_SIZE }]);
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

export async function fetchGroup(
  program: PaypulseProgram,
  address: PublicKey,
): Promise<Group | null> {
  const account = await program.account.group.fetchNullable(address);
  return account ? toGroup(address, account) : null;
}

/** The groups `wallet` belongs to, by name. */
export async function fetchGroupsOf(
  program: PaypulseProgram,
  wallet: PublicKey,
): Promise<Group[]> {
  const memberships = await program.account.member.all([
    matches(MEMBER_WALLET_OFFSET, wallet),
  ]);
  const addresses = memberships.map(({ account }) => account.group);
  const accounts = await program.account.group.fetchMultiple(addresses);
  return accounts
    .flatMap((account, index) =>
      account ? [toGroup(addresses[index], account)] : [],
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The wallets in `group`. */
export async function fetchMembers(
  program: PaypulseProgram,
  group: PublicKey,
): Promise<PublicKey[]> {
  const memberships = await program.account.member.all([
    matches(MEMBER_GROUP_OFFSET, group),
  ]);
  return memberships.map(({ account }) => account.wallet);
}

export async function fetchIsMember(
  program: PaypulseProgram,
  group: PublicKey,
  wallet: PublicKey,
): Promise<boolean> {
  const membership = findMember(group, wallet);
  return (await program.account.member.fetchNullable(membership)) !== null;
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
