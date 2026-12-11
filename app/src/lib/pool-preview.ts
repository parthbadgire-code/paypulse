import { Connection } from "@solana/web3.js";
import { cluster } from "@/config/cluster";
import { parseAddress } from "./address";
import { createProgram } from "./program/client";
import type { Pool } from "./program/pool";
import { fetchPool } from "./program/queries";

/**
 * Reads a pool on the server, for the preview a shared link shows. Null when
 * the address is not a pool or the cluster cannot be reached: a preview falls
 * back to the site's own, and the page itself reports the problem.
 */
export async function loadPoolPreview(address: string): Promise<Pool | null> {
  const key = parseAddress(address);
  if (!key) return null;

  try {
    const connection = new Connection(cluster.rpcUrl, "confirmed");
    return await fetchPool(createProgram(connection), key);
  } catch {
    return null;
  }
}
