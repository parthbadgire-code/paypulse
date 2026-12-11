import type { PublicKey } from "@solana/web3.js";

/** Every pool-specific query lives under `pool(address)`, so one invalidation refreshes them all. */
export const queryKeys = {
  clockOffset: ["clock-offset"] as const,
  pools: ["pools"] as const,
  pool: (address: PublicKey) => ["pool", address.toBase58()] as const,
  contributions: (pool: PublicKey) =>
    [...queryKeys.pool(pool), "contributions"] as const,
  activity: (pool: PublicKey) => [...queryKeys.pool(pool), "activity"] as const,
  contributionsBy: (contributor: PublicKey) =>
    ["contributions-by", contributor.toBase58()] as const,
  usdcBalance: (owner: PublicKey) =>
    ["usdc-balance", owner.toBase58()] as const,
};
