import { BN } from "@coral-xyz/anchor";
import {
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import { Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import { chainTime, DAY, travelTo } from "./clock";
import { payer, program } from "./env";
import { ensureMember, GroupFixture, openGroup } from "./groups";
import { findContributionRecord, findMember, findPool, findVault } from "./pda";
import { Actor, createActor, createActors, usdc, USDC_MINT } from "./tokens";

export type PoolStatus = "funding" | "settled" | "expired" | "cancelled";

/** A pool that exists on chain, with what a test needs to act on it. */
export interface PoolFixture {
  address: PublicKey;
  group: GroupFixture;
  vault: PublicKey;
  organizer: Actor;
  recipient: Actor;
  poolId: BN;
  target: number;
  deadline: number;
}

export interface CreatePoolParams {
  organizer: Actor;
  /** Account named as the organizer's membership. Defaults to one in a new group. */
  membership?: PublicKey;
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
  /** Defaults to a new group created by the organizer. */
  group?: GroupFixture;
  organizer?: Actor;
  recipient?: Actor;
  poolId?: BN;
  /** Target in base units. Defaults to 500 USDC. */
  target?: number;
  /** Unix timestamp. Defaults to 24 hours from the validator's current time. */
  deadline?: number;
  title?: string;
}

/** Sends `create_pool` with the terms exactly as given. */
export async function createPool(params: CreatePoolParams): Promise<string> {
  const pool = findPool(params.organizer.publicKey, params.poolId);
  const membership =
    params.membership ??
    findMember(
      (await openGroup(params.organizer)).address,
      params.organizer.publicKey,
    );

  return program.methods
    .createPool(
      params.poolId,
      new BN(params.target),
      new BN(params.deadline),
      params.title,
    )
    .accountsStrict({
      organizer: params.organizer.publicKey,
      membership,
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

/**
 * Creates a pool, with a fresh recipient unless given. The organizer defaults
 * to the group's creator.
 */
export async function openPool(
  options: OpenPoolOptions = {},
): Promise<PoolFixture> {
  const organizer =
    options.organizer ?? options.group?.creator ?? (await createActor());
  const group = options.group ?? (await openGroup(organizer));
  const recipient = options.recipient ?? (await createActor());
  const poolId = options.poolId ?? new BN(1);
  const target = options.target ?? usdc(500);
  const deadline = options.deadline ?? (await chainTime()) + DAY;
  const title = options.title ?? DEFAULT_TITLE;

  await createPool({
    organizer,
    membership: findMember(group.address, organizer.publicKey),
    recipient: recipient.publicKey,
    poolId,
    target,
    deadline,
    title,
  });

  const address = findPool(organizer.publicKey, poolId);
  return {
    address,
    group,
    vault: findVault(address),
    organizer,
    recipient,
    poolId,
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

/** Deposits into a pool, joining its group first if the wallet has not. */
export async function contribute(
  pool: PoolFixture,
  contributor: Actor,
  amount: number,
  contributorUsdc: PublicKey = contributor.usdcAccount,
  note = "",
): Promise<string> {
  await ensureMember(pool.group, contributor);
  return depositAs(
    pool,
    contributor,
    amount,
    findMember(pool.group.address, contributor.publicKey),
    contributorUsdc,
    note,
  );
}

/** Sends `contribute` naming `membership` as the proof of belonging. */
export function depositAs(
  pool: PoolFixture,
  contributor: Actor,
  amount: number,
  membership: PublicKey,
  contributorUsdc: PublicKey = contributor.usdcAccount,
  note = "",
): Promise<string> {
  return program.methods
    .contribute(new BN(amount), note)
    .accountsStrict({
      contributor: contributor.publicKey,
      pool: pool.address,
      membership,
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

/**
 * Sends `settle_pool` signed by `signer`, paying into the signer's own token
 * account. `rentReceiver` is the wallet named as the organizer and `mint` the
 * mint named as USDC.
 */
export function settlePool(
  pool: PoolFixture,
  signer: Actor = pool.recipient,
  rentReceiver: PublicKey = pool.organizer.publicKey,
  mint: PublicKey = USDC_MINT,
): Promise<string> {
  return program.methods
    .settlePool()
    .accountsStrict({
      recipient: signer.publicKey,
      organizer: rentReceiver,
      pool: pool.address,
      poolVault: pool.vault,
      usdcMint: mint,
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

export interface RefundOptions {
  /** Who sends the transaction. Defaults to a wallet unrelated to the pool. */
  caller?: Keypair;
  /** The wallet named as the one to pay. Defaults to the record's owner. */
  payTo?: PublicKey;
  /** The token account to pay into. Defaults to the associated one of `payTo`. */
  payInto?: PublicKey;
  /** The wallet named as the organizer. Defaults to the real one. */
  rentReceiver?: PublicKey;
  /** The record to pay out. Defaults to the one `recordOwner` has in this pool. */
  record?: PublicKey;
  /** The mint named as USDC. Defaults to the real one. */
  mint?: PublicKey;
}

/** Builds `claim_refund` for the contribution record of `recordOwner`. */
export function refundOf(
  pool: PoolFixture,
  recordOwner: PublicKey,
  {
    caller = payer,
    payTo = recordOwner,
    payInto = getAssociatedTokenAddressSync(USDC_MINT, payTo),
    rentReceiver = pool.organizer.publicKey,
    record = findContributionRecord(pool.address, recordOwner),
    mint = USDC_MINT,
  }: RefundOptions = {},
) {
  return program.methods
    .claimRefund()
    .accountsStrict({
      caller: caller.publicKey,
      contributor: payTo,
      organizer: rentReceiver,
      pool: pool.address,
      poolVault: pool.vault,
      usdcMint: mint,
      contributionRecord: record,
      contributorUsdc: payInto,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .signers([caller]);
}

/** Sends `claim_refund` for the contribution record of `recordOwner`. */
export function claimRefund(
  pool: PoolFixture,
  recordOwner: PublicKey,
  options: RefundOptions = {},
): Promise<string> {
  return refundOf(pool, recordOwner, options).rpc();
}

/**
 * Sends `cancel_pool` signed by `signer`, who claims to be the organizer.
 * `mint` is the mint named as USDC.
 */
export function cancelPool(
  pool: PoolFixture,
  signer: Actor = pool.organizer,
  mint: PublicKey = USDC_MINT,
): Promise<string> {
  return program.methods
    .cancelPool()
    .accountsStrict({
      organizer: signer.publicKey,
      pool: pool.address,
      poolVault: pool.vault,
      usdcMint: mint,
      tokenProgram: TOKEN_PROGRAM_ID,
    })
    .signers([signer.keypair])
    .rpc();
}

/**
 * Sends `close_record` signed by `signer` for the contribution record of
 * `recordOwner`, which defaults to the signer's own. `record` replaces the
 * one that wallet has in this pool.
 */
export function closeRecord(
  pool: PoolFixture,
  signer: Actor,
  recordOwner: PublicKey = signer.publicKey,
  record: PublicKey = findContributionRecord(pool.address, recordOwner),
): Promise<string> {
  return program.methods
    .closeRecord()
    .accountsStrict({
      contributor: signer.publicKey,
      pool: pool.address,
      contributionRecord: record,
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
