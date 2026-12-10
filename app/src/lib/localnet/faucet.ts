import {
  type Connection,
  LAMPORTS_PER_SOL,
  type PublicKey,
} from "@solana/web3.js";
import { usdc } from "@/lib/usdc";

const TOP_UP_USDC = usdc(1_000);
const TOP_UP_SOL = 5;

/**
 * Gives `owner` SOL for fees and test USDC on a local Surfpool validator.
 * `surfnet_setTokenAccount` is a Surfpool cheatcode and does not exist on any
 * public cluster.
 */
export async function requestTestFunds(
  connection: Connection,
  owner: PublicKey,
  mint: PublicKey,
  currentBalance: bigint,
): Promise<void> {
  const airdrop = await connection.requestAirdrop(
    owner,
    TOP_UP_SOL * LAMPORTS_PER_SOL,
  );
  await connection.confirmTransaction(airdrop, "confirmed");

  await callCheatcode(connection, "surfnet_setTokenAccount", [
    owner.toBase58(),
    mint.toBase58(),
    { amount: Number(currentBalance + TOP_UP_USDC) },
  ]);
}

async function callCheatcode(
  connection: Connection,
  method: string,
  params: unknown[],
): Promise<void> {
  const response = await fetch(connection.rpcEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const { error } = await response.json();
  if (error) throw new Error(`${method} failed: ${error.message}`);
}
