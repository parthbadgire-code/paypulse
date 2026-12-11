import { BN } from "@coral-xyz/anchor";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import { Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import { chainTime, DAY, travelTo } from "./clock";
import { payer, program } from "./env";
import { findContributionRecord, findPool, findVault } from "./pda";
import { Actor, createActor, createActors, usdc, USDC_MINT } from "./tokens";

export type PoolStatus = "funding" | "settled" | "expired";

/** A pool that exists on chain, with what a test needs to act on it. */
export interface PoolFixture {
  address: PublicKey;
  vault: PublicKey;
  organizer: Actor;
  recipient: Actor;
  target: number;
  deadline: number;
}

export interface CreatePoolParams {
  organizer: Actor;
  recipient: PublicKey;
  /** Defaults to USDC, the only mint the program accepts. */
  mint?: PublicKey;
  poolId: BN;
  target: number;
  deadline: number;
  title: string;
}

/** Title given to pools whose test does not care what they are called. */
export const DEFAULT_TITLE = "Lisbon villa";

export interface OpenPoolOptions {
  organizer?: Actor;
  recipient?: Actor;
  poolId?: BN;
  /** Target in base units. Defaults to 500 USDC. */
  target?: number;
  /** Unix timestamp. Defaults to 24 hours from the validator's current time. */
  deadline?: number;
  title?: string;
}

/** Sends `create_pool` exactly as given, without waiting on any defaults. */
export function createPool(params: CreatePoolParams): Promise<string> {
  const pool = findPool(params.organizer.publicKey, params.poolId);

  return program.methods
    .createPool(
      params.poolId,
      new BN(params.target),
      new BN(params.deadline),
      params.title,
    )
    .accountsStrict({
      organizer: params.organizer.publicKey,
      recipient: params.recipient,
      usdcMint: params.mint ?? USDC_MINT,
      pool,
      poolVault: findVault(pool),
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .signers([params.organizer.keypair])
    .rpc();
}

/** Creates a pool, with a fresh organizer and recipient unless given. */
export async function openPool(
  options: OpenPoolOptions = {},
): Promise<PoolFixture> {
  const organizer = options.organizer ?? (await createActor());
  const recipient = options.recipient ?? (await createActor());
  const poolId = options.poolId ?? new BN(1);
  const target = options.target ?? usdc(500);
  const deadline = options.deadline ?? (await chainTime()) + DAY;
  const title = options.title ?? DEFAULT_TITLE;

  await createPool({
    organizer,
    recipient: recipient.publicKey,
    poolId,
    target,
    deadline,
    title,
  });

  const address = findPool(organizer.publicKey, poolId);
  return {
    address,
    vault: findVault(address),
    organizer,
    recipient,
    target,
    deadline,
  };
}

/**
 * Creates a pool and makes one deposit per entry of `deposits`, each from a
 * fresh contributor who holds exactly that amount.
 */
export async function openPoolWithDeposits(
  deposits: number[],
  options: OpenPoolOptions = {},
): Promise<{ pool: PoolFixture; contributors: Actor[] }> {
  const pool = await openPool(options);
  const contributors = await createActors(deposits);

  for (const [index, contributor] of contributors.entries()) {
    await contribute(pool, contributor, deposits[index]);
  }
  return { pool, contributors };
}

export function contribute(
  pool: PoolFixture,
  contributor: Actor,
  amount: number,
  contributorUsdc: PublicKey = contributor.usdcAccount,
  note = "",
): Promise<string> {
  return program.methods
    .contribute(new BN(amount), note)
    .accountsStrict({
      contributor: contributor.publicKey,
      pool: pool.address,
      poolVault: pool.vault,
      contributorUsdc,
      contributionRecord: findContributionRecord(
        pool.address,
        contributor.publicKey,
      ),
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
    })
    .signers([contributor.keypair])
    .rpc();
}

/** Sends `settle_pool` signed by `signer`, paying into the signer's own token account. */
export function settlePool(
  pool: PoolFixture,
  signer: Actor = pool.recipient,
): Promise<string> {
  return program.methods
    .settlePool()
    .accountsStrict({
      recipient: signer.publicKey,
      pool: pool.address,
      poolVault: pool.vault,
      recipientUsdc: signer.usdcAccount,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .signers([signer.keypair])
    .rpc();
}

export function expirePool(
  pool: PoolFixture,
  caller: Keypair = payer,
): Promise<string> {
  return program.methods
    .expirePool()
    .accountsStrict({ caller: caller.publicKey, pool: pool.address })
    .signers([caller])
    .rpc();
}

/**
 * Sends `claim_refund` signed by `signer` for the record of `recordOwner`,
 * paying into the signer's own token account.
 */
export function claimRefund(
  pool: PoolFixture,
  signer: Actor,
  recordOwner: PublicKey = signer.publicKey,
): Promise<string> {
  return program.methods
    .claimRefund()
    .accountsStrict({
      contributor: signer.publicKey,
      pool: pool.address,
      poolVault: pool.vault,
      contributorUsdc: signer.usdcAccount,
      contributionRecord: findContributionRecord(pool.address, recordOwner),
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .signers([signer.keypair])
    .rpc();
}

/** Moves the clock to the pool's deadline and expires it. */
export async function expireAtDeadline(pool: PoolFixture): Promise<void> {
  await travelTo(pool.deadline);
  await expirePool(pool);
}

export function fetchPool(pool: PoolFixture) {
  return program.account.pool.fetch(pool.address);
}

export function fetchContributionRecord(
  pool: PoolFixture,
  contributor: PublicKey,
) {
  return program.account.contributionRecord.fetch(
    findContributionRecord(pool.address, contributor),
  );
}

/** Reads the name of an Anchor enum value such as `{ funding: {} }`. */
export function statusOf(pool: { status: object }): PoolStatus {
  return Object.keys(pool.status)[0] as PoolStatus;
}
