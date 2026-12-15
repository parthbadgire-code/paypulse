import type { PublicKey } from "@solana/web3.js";

/** How often balances are read again, to catch money arriving from elsewhere. */
export const BALANCE_REFRESH_MS = 15_000;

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
  group: (address: PublicKey) => ["group", address.toBase58()] as const,
  members: (group: PublicKey) =>
    [...queryKeys.group(group), "members"] as const,
  isMember: (group: PublicKey, wallet: PublicKey) =>
    [...queryKeys.group(group), "member", wallet.toBase58()] as const,
  groupsOf: (wallet: PublicKey) => ["groups-of", wallet.toBase58()] as const,
  solBalance: (owner: PublicKey) => ["sol-balance", owner.toBase58()] as const,
  usdcBalance: (owner: PublicKey) =>
    ["usdc-balance", owner.toBase58()] as const,
};
