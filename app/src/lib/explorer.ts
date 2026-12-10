import { cluster } from "@/config/cluster";

/** Link to a transaction or account on Solana Explorer for the active cluster. */
export function explorerUrl(kind: "tx" | "address", id: string): string {
  const url = new URL(`https://explorer.solana.com/${kind}/${id}`);
  if (cluster.isLocal) {
    url.searchParams.set("cluster", "custom");
    url.searchParams.set("customUrl", cluster.rpcUrl);
  } else {
    url.searchParams.set("cluster", cluster.name);
  }
  return url.toString();
}
