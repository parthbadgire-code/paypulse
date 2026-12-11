import { BN } from "@coral-xyz/anchor";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { type PublicKey, SystemProgram } from "@solana/web3.js";
import type { PaypulseProgram } from "./client";
import { findContributionRecord, findPool, findVault } from "./pda";
import type { Pool } from "./pool";

export interface PoolTerms {
  title: string;
  recipient: PublicKey;
  mint: PublicKey;
  /** Base units. */
  target: bigint;
  /** Unix seconds on the validator's clock. */
  deadline: number;
}

/** Opens a pool owned by the connected wallet and returns its address. */
export async function createPool(
  program: PaypulseProgram,
  terms: PoolTerms,
): Promise<{ signature: string; pool: PublicKey }> {
  const organizer = signer(program);
  // The id only has to be unique per organizer.
  const poolId = new BN(Date.now());
  const pool = findPool(organizer, poolId);

  const signature = await program.methods
    .createPool(poolId, toBN(terms.target), new BN(terms.deadline), terms.title)
    .accountsStrict({
      organizer,
      recipient: terms.recipient,
      usdcMint: terms.mint,
      pool,
      poolVault: findVault(pool),
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();

  return { signature, pool };
}

/** Moves `amount` from the connected wallet into the pool's vault. */
export function contribute(
  program: PaypulseProgram,
  pool: Pool,
  amount: bigint,
): Promise<string> {
  const contributor = signer(program);

  return program.methods
    .contribute(toBN(amount))
    .accountsStrict({
      contributor,
      pool: pool.address,
      poolVault: findVault(pool.address),
      contributorUsdc: getAssociatedTokenAddressSync(pool.mint, contributor),
      contributionRecord: findContributionRecord(pool.address, contributor),
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
}

/** Pays a full pool out to the connected wallet, which must be its recipient. */
export function settlePool(
  program: PaypulseProgram,
  pool: Pool,
): Promise<string> {
  const recipient = signer(program);
  const recipientUsdc = getAssociatedTokenAddressSync(pool.mint, recipient);

  return program.methods
    .settlePool()
    .accountsStrict({
      recipient,
      pool: pool.address,
      poolVault: findVault(pool.address),
      recipientUsdc,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .preInstructions([ensureTokenAccount(recipient, recipientUsdc, pool.mint)])
    .rpc();
}

/** Closes a pool that missed its target. Any wallet may do this after the deadline. */
export function expirePool(
  program: PaypulseProgram,
  pool: Pool,
): Promise<string> {
  return program.methods
    .expirePool()
    .accountsStrict({ caller: signer(program), pool: pool.address })
    .rpc();
}

/** Returns the connected wallet's own deposit from an expired pool. */
export function claimRefund(
  program: PaypulseProgram,
  pool: Pool,
): Promise<string> {
  const contributor = signer(program);
  const contributorUsdc = getAssociatedTokenAddressSync(pool.mint, contributor);

  return program.methods
    .claimRefund()
    .accountsStrict({
      contributor,
      pool: pool.address,
      poolVault: findVault(pool.address),
      contributorUsdc,
      contributionRecord: findContributionRecord(pool.address, contributor),
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .preInstructions([
      ensureTokenAccount(contributor, contributorUsdc, pool.mint),
    ])
    .rpc();
}

/** Creates the owner's token account if it does not exist yet, so a payout cannot fail on it. */
function ensureTokenAccount(
  owner: PublicKey,
  tokenAccount: PublicKey,
  mint: PublicKey,
) {
  return createAssociatedTokenAccountIdempotentInstruction(
    owner,
    tokenAccount,
    owner,
    mint,
  );
}

function signer(program: PaypulseProgram): PublicKey {
  const wallet = program.provider.publicKey;
  if (!wallet) throw new Error("Connect a wallet first.");
  return wallet;
}

function toBN(value: bigint): BN {
  return new BN(value.toString());
}
