import type { BN } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { PROGRAM_ID } from "./client";

const POOL_SEED = Buffer.from("pool");
const VAULT_SEED = Buffer.from("vault");
const CONTRIBUTION_SEED = Buffer.from("contribution");

function derive(seeds: Buffer[]): PublicKey {
  return PublicKey.findProgramAddressSync(seeds, PROGRAM_ID)[0];
}

export function findPool(organizer: PublicKey, poolId: BN): PublicKey {
  return derive([
    POOL_SEED,
    organizer.toBuffer(),
    poolId.toArrayLike(Buffer, "le", 8),
  ]);
}

export function findVault(pool: PublicKey): PublicKey {
  return derive([VAULT_SEED, pool.toBuffer()]);
}

export function findContributionRecord(
  pool: PublicKey,
  contributor: PublicKey,
): PublicKey {
  return derive([CONTRIBUTION_SEED, pool.toBuffer(), contributor.toBuffer()]);
}
