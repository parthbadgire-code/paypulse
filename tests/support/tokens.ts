import {
  createAssociatedTokenAccountInstruction,
  createMint,
  createMintToInstruction,
  getAccount,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import {
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";
import { connection, payer, provider } from "./env";

export const USDC_DECIMALS = 6;

/** Converts whole USDC to base units. */
export const usdc = (amount: number): number =>
  Math.round(amount * 10 ** USDC_DECIMALS);

/** A wallet together with its USDC token account. */
export interface Actor {
  keypair: Keypair;
  publicKey: PublicKey;
  usdcAccount: PublicKey;
}

/** Creates a mock USDC mint controlled by the test payer. */
export function createUsdcMint(): Promise<PublicKey> {
  return createMint(connection, payer, payer.publicKey, null, USDC_DECIMALS);
}

/**
 * Creates one funded wallet per entry of `balances`, each holding that many
 * USDC base units of `mint`, in a single transaction.
 */
export async function createActors(
  mint: PublicKey,
  balances: number[],
): Promise<Actor[]> {
  if (balances.length === 0) return [];

  const tx = new Transaction();

  const actors = balances.map((balance) => {
    const keypair = Keypair.generate();
    const usdcAccount = getAssociatedTokenAddressSync(mint, keypair.publicKey);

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
        mint,
      ),
    );
    if (balance > 0) {
      tx.add(
        createMintToInstruction(mint, usdcAccount, payer.publicKey, balance),
      );
    }

    return { keypair, publicKey: keypair.publicKey, usdcAccount };
  });

  await provider.sendAndConfirm(tx);
  return actors;
}

export async function createActor(
  mint: PublicKey,
  balance = 0,
): Promise<Actor> {
  const [actor] = await createActors(mint, [balance]);
  return actor;
}

/** Balance of a token account in base units. */
export async function tokenBalance(tokenAccount: PublicKey): Promise<number> {
  return Number((await getAccount(connection, tokenAccount)).amount);
}
