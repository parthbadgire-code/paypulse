import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import type { Paypulse } from "../../target/types/paypulse";

export const provider = anchor.AnchorProvider.env();
anchor.setProvider(provider);

export const connection = provider.connection;
export const program = anchor.workspace.paypulse as Program<Paypulse>;

/** The Anchor.toml wallet. It pays for test setup and is the mock USDC mint authority. */
export const payer = (provider.wallet as anchor.Wallet).payer;
