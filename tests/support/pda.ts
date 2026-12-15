import { BN } from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";
import { program } from "./env";

const GROUP_SEED = Buffer.from("group");
const MEMBER_SEED = Buffer.from("member");
const POOL_SEED = Buffer.from("pool");
const VAULT_SEED = Buffer.from("vault");
const CONTRIBUTION_SEED = Buffer.from("contribution");

export function findGroup(creator: PublicKey, groupId: BN): PublicKey {
  return PublicKey.findProgramAddressSync(
    [GROUP_SEED, creator.toBuffer(), groupId.toArrayLike(Buffer, "le", 8)],
    program.programId,
  )[0];
}

export function findMember(group: PublicKey, wallet: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [MEMBER_SEED, group.toBuffer(), wallet.toBuffer()],
    program.programId,
  )[0];
}

export function findPool(organizer: PublicKey, poolId: BN): PublicKey {
  return PublicKey.findProgramAddressSync(
    [POOL_SEED, organizer.toBuffer(), poolId.toArrayLike(Buffer, "le", 8)],
    program.programId,
  )[0];
}

export function findVault(pool: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [VAULT_SEED, pool.toBuffer()],
    program.programId,
  )[0];
}

export function findContributionRecord(
  pool: PublicKey,
  contributor: PublicKey,
): PublicKey {
  return PublicKey.findProgramAddressSync(
    [CONTRIBUTION_SEED, pool.toBuffer(), contributor.toBuffer()],
    program.programId,
  )[0];
}
