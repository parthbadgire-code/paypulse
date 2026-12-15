import { Keypair, type PublicKey } from "@solana/web3.js";
import type { Contribution, Pool } from "./pool";

/** A fresh wallet address for a test. */
export const wallet = (): PublicKey => Keypair.generate().publicKey;

/** A 500 USDC pool with nothing in it, closing at second 1000. */
export function testPool(overrides: Partial<Pool> = {}): Pool {
  return {
    address: wallet(),
    group: wallet(),
    title: "Lisbon villa",
    organizer: wallet(),
    recipient: wallet(),
    mint: wallet(),
    target: 500_000_000n,
    raised: 0n,
    deadline: 1000,
    status: "funding",
    ...overrides,
  };
}

export function testContribution(
  pool: Pool,
  contributor: PublicKey,
  amount: bigint,
): Contribution {
  return { pool: pool.address, contributor, amount };
}
