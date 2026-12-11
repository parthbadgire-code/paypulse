import type { PublicKey } from "@solana/web3.js";
import type { Contribution, Pool } from "./program/pool";

/** The label of a pool the viewer is the recipient of. */
export const RECIPIENT_ROLE = "Pays you";

/** How `viewer` is involved in `pool`, in words for a label. Empty when not at all. */
export function poolRoles(
  pool: Pool,
  viewer: PublicKey | null,
  ownContributions: Contribution[],
): string[] {
  if (!viewer) return [];

  const roles: string[] = [];
  if (pool.organizer.equals(viewer)) roles.push("You organize");
  if (pool.recipient.equals(viewer)) roles.push(RECIPIENT_ROLE);
  if (ownContributions.some((entry) => entry.pool.equals(pool.address))) {
    roles.push("You paid in");
  }
  return roles;
}
