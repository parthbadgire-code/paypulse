import { AnchorProvider, Program } from "@coral-xyz/anchor";
import type { AnchorWallet } from "@solana/wallet-adapter-react";
import { type Connection, PublicKey } from "@solana/web3.js";
import idl from "./idl/paypulse.json";
import type { Paypulse } from "./idl/paypulse";

export type PaypulseProgram = Program<Paypulse>;

export const PROGRAM_ID = new PublicKey(idl.address);

/**
 * The program client. Without a wallet it can only read accounts; sending an
 * instruction needs a connected wallet to sign.
 */
export function createProgram(
  connection: Connection,
  wallet?: AnchorWallet,
): PaypulseProgram {
  const provider = wallet
    ? new AnchorProvider(connection, wallet, { commitment: "confirmed" })
    : { connection };
  return new Program<Paypulse>(idl as Paypulse, provider);
}

/** The connected wallet, which signs and pays for whatever is sent. */
export function signer(program: PaypulseProgram): PublicKey {
  const wallet = program.provider.publicKey;
  if (!wallet) throw new Error("Connect a wallet first.");
  return wallet;
}
