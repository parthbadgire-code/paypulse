import { BN } from "@coral-xyz/anchor";
import {
  createAssociatedTokenAccountIdempotentInstruction,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import {
  type Keypair,
  type PublicKey,
  SystemProgram,
  Transaction,
  type TransactionInstruction,
} from "@solana/web3.js";
import { type PaypulseProgram, signer } from "./client";
import { joining } from "./group-instructions";
import { findContributionRecord, findMember, findPool, findVault } from "./pda";
import type { Pool } from "./pool";

export interface PoolTerms {
  /** The group whose members can pay in. */
  group: PublicKey;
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
      membership: findMember(terms.group, organizer),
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

/** What a contributor sends: an amount in base units and a note, which may be empty. */
export interface Deposit {
  amount: bigint;
  note: string;
}

/**
 * Moves the deposit from the connected wallet into the pool's vault. With an
 * `invite`, the wallet first joins the pool's group in the same signature.
 */
export async function contribute(
  program: PaypulseProgram,
  pool: Pool,
  { amount, note }: Deposit,
  invite: Keypair | null,
): Promise<string> {
  const contributor = signer(program);

  const deposit = program.methods
    .contribute(toBN(amount), note)
    .accountsStrict({
      contributor,
      pool: pool.address,
      membership: findMember(pool.group, contributor),
      poolVault: findVault(pool.address),
      contributorUsdc: getAssociatedTokenAddressSync(pool.mint, contributor),
      contributionRecord: findContributionRecord(pool.address, contributor),
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    });
  if (!invite) return deposit.rpc();

  return deposit
    .preInstructions([await joining(program, pool.group, invite).instruction()])
    .signers([invite])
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
      organizer: pool.organizer,
      pool: pool.address,
      poolVault: findVault(pool.address),
      usdcMint: pool.mint,
      recipientUsdc,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .preInstructions([ensureTokenAccount(recipient, recipient, pool.mint)])
    .rpc();
}

/**
 * Closes a pool that missed its target, or a full one its recipient left
 * uncollected, and sends each of `contributors` their deposit back in the
 * same signature. Any wallet may do this once the program allows it.
 */
export async function expireAndRefund(
  program: PaypulseProgram,
  pool: Pool,
  contributors: PublicKey[],
): Promise<string[]> {
  const expire = await program.methods
    .expirePool()
    .accountsStrict({ caller: signer(program), pool: pool.address })
    .instruction();
  return sendRefunds(program, pool, contributors, [expire]);
}

/** Refunds that fit in one transaction with room to spare. */
const REFUNDS_PER_TRANSACTION = 4;

/**
 * Sends each of `contributors` their deposit back from an expired pool. The
 * program pays the wallet stored with each deposit and nobody else; the
 * connected wallet pays the fees, and for a USDC account if a contributor no
 * longer has one. `first` runs before the first refund. The wallet signs
 * every batch at once.
 */
export async function sendRefunds(
  program: PaypulseProgram,
  pool: Pool,
  contributors: PublicKey[],
  first: TransactionInstruction[] = [],
): Promise<string[]> {
  const { provider } = program;
  if (!provider.sendAll) throw new Error("Connect a wallet first.");
  const caller = signer(program);

  const refunds = await Promise.all(
    contributors.map(async (contributor) => [
      ensureTokenAccount(caller, contributor, pool.mint),
      await program.methods
        .claimRefund()
        .accountsStrict({
          caller,
          contributor,
          organizer: pool.organizer,
          pool: pool.address,
          poolVault: findVault(pool.address),
          usdcMint: pool.mint,
          contributionRecord: findContributionRecord(pool.address, contributor),
          contributorUsdc: getAssociatedTokenAddressSync(
            pool.mint,
            contributor,
          ),
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .instruction(),
    ]),
  );

  const batches = [first];
  refunds.forEach((refund, index) => {
    if (index > 0 && index % REFUNDS_PER_TRANSACTION === 0) batches.push([]);
    batches.at(-1)!.push(...refund);
  });
  return provider.sendAll(
    batches
      .filter((batch) => batch.length > 0)
      .map((batch) => ({ tx: new Transaction().add(...batch) })),
  );
}

/** Cancels a pool nobody has paid into. Only its organizer can. */
export function cancelPool(
  program: PaypulseProgram,
  pool: Pool,
): Promise<string> {
  return program.methods
    .cancelPool()
    .accountsStrict({
      organizer: signer(program),
      pool: pool.address,
      poolVault: findVault(pool.address),
      usdcMint: pool.mint,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .rpc();
}

/**
 * Closes the connected wallet's record in a pool that has paid out, which
 * returns the SOL it cost to open.
 */
export function closeRecord(
  program: PaypulseProgram,
  pool: Pool,
): Promise<string> {
  const contributor = signer(program);

  return program.methods
    .closeRecord()
    .accountsStrict({
      contributor,
      pool: pool.address,
      contributionRecord: findContributionRecord(pool.address, contributor),
    })
    .rpc();
}

/**
 * Creates the owner's token account at `payer`'s cost if it does not exist
 * yet, so a payout cannot fail on it.
 */
function ensureTokenAccount(
  payer: PublicKey,
  owner: PublicKey,
  mint: PublicKey,
) {
  return createAssociatedTokenAccountIdempotentInstruction(
    payer,
    getAssociatedTokenAddressSync(mint, owner),
    owner,
    mint,
  );
}

function toBN(value: bigint): BN {
  return new BN(value.toString());
}
