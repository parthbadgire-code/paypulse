import type { PublicKey } from "@solana/web3.js";
import type { Contribution, Pool } from "./program/pool";

/** How `viewer` is involved in `pool`, in words for a label. Empty when not at all. */
export function poolRoles(
  pool: Pool,
  viewer: PublicKey | null,
  ownContributions: Contribution[],
): string[] {
  if (!viewer) return [];

  const roles: string[] = [];
  if (pool.organizer.equals(viewer)) roles.push("You organize");
  if (pool.recipient.equals(viewer)) roles.push("Pays you");
  if (ownContributions.some((entry) => entry.pool.equals(pool.address))) {
    roles.push("You paid in");
  }
  return roles;
}
