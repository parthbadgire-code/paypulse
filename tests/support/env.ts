import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import type { PublicKey } from "@solana/web3.js";
import type { Paypulse } from "../../target/types/paypulse";

export const provider = anchor.AnchorProvider.env();
anchor.setProvider(provider);

export const connection = provider.connection;
export const program = anchor.workspace.paypulse as Program<Paypulse>;

/** The Anchor.toml wallet. It pays for test setup. */
export const payer = (provider.wallet as anchor.Wallet).payer;

export async function accountExists(address: PublicKey): Promise<boolean> {
  return (await connection.getAccountInfo(address)) !== null;
}
