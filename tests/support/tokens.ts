import {
  createAssociatedTokenAccount,
  createAssociatedTokenAccountInstruction,
  createMint,
  getAccount,
  getAssociatedTokenAddressSync,
  getMint,
  mintTo,
  transfer,
} from "@solana/spl-token";
import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import { connection, payer, provider } from "./env";
import { cheatcode } from "./surfnet";

export const USDC_DECIMALS = 6;

/**
 * The only mint the program accepts. Surfpool forks mainnet, so the real USDC
 * mint exists on the local validator.
 */
export const USDC_MINT = new PublicKey(
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
);

/** Converts whole USDC to base units. */
export const usdc = (amount: number): number =>
  Math.round(amount * 10 ** USDC_DECIMALS);

/** A wallet together with its USDC token account. */
export interface Actor {
  keypair: Keypair;
  publicKey: PublicKey;
  usdcAccount: PublicKey;
}

/**
 * Creates one wallet per entry of `balances`, each with SOL for fees and that
 * many USDC base units. Nobody here can mint real USDC, so the balances are
 * written with surfpool's `surfnet_setTokenAccount`.
 */
export async function createActors(balances: number[]): Promise<Actor[]> {
  if (balances.length === 0) return [];

  const tx = new Transaction();

  const actors = balances.map(() => {
    const keypair = Keypair.generate();
    const usdcAccount = getAssociatedTokenAddressSync(
      USDC_MINT,
      keypair.publicKey,
    );

    tx.add(
      SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: keypair.publicKey,
        lamports: LAMPORTS_PER_SOL,
      }),
      createAssociatedTokenAccountInstruction(
        payer.publicKey,
        usdcAccount,
        keypair.publicKey,
        USDC_MINT,
      ),
    );

    return { keypair, publicKey: keypair.publicKey, usdcAccount };
  });

  await provider.sendAndConfirm(tx);
  await Promise.all(
    actors.map((actor, index) =>
      balances[index] > 0
        ? cheatcode("surfnet_setTokenAccount", [
            actor.publicKey.toBase58(),
            USDC_MINT.toBase58(),
            { amount: balances[index] },
          ])
        : undefined,
    ),
  );
  return actors;
}

export async function createActor(balance = 0): Promise<Actor> {
  const [actor] = await createActors([balance]);
  return actor;
}

/**
 * Creates a token that is not USDC and gives `owner` an account holding
 * `balance` of it, for checking that the program refuses other tokens.
 */
export async function createOtherToken(
  owner: PublicKey,
  balance = 0,
): Promise<{ mint: PublicKey; account: PublicKey }> {
  const mint = await createMint(
    connection,
    payer,
    payer.publicKey,
    null,
    USDC_DECIMALS,
  );
  const account = await createAssociatedTokenAccount(
    connection,
    payer,
    mint,
    owner,
  );
  if (balance > 0) {
    await mintTo(connection, payer, mint, account, payer, balance);
  }
  return { mint, account };
}

/**
 * Sends USDC straight to a pool's vault from a fresh wallet, the way a
 * confused or hostile user could. The program does not count it.
 */
export async function sendStrayUsdc(
  vault: PublicKey,
  amount: number,
): Promise<void> {
  const sender = await createActor(amount);
  await transfer(
    connection,
    payer,
    sender.usdcAccount,
    vault,
    sender.keypair,
    amount,
  );
}

/** All USDC in existence, in base units. A burn lowers it. */
export async function usdcSupply(): Promise<bigint> {
  return (await getMint(connection, USDC_MINT)).supply;
}

/** Balance of a token account in base units. */
export async function tokenBalance(tokenAccount: PublicKey): Promise<number> {
  return Number((await getAccount(connection, tokenAccount)).amount);
}
