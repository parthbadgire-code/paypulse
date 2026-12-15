import { PublicKey } from "@solana/web3.js";

export type ClusterName = "localnet" | "devnet";

export interface Cluster {
  name: ClusterName;
  label: string;
  rpcUrl: string;
  /** The token every pool in this app is denominated in. */
  usdcMint: PublicKey;
  /** A local Surfpool validator: it can hand out test funds and has no public explorer. */
  isLocal: boolean;
}

/** Where a devnet wallet gets the USDC this app uses. */
export const USDC_FAUCET_URL = "https://faucet.circle.com/";

const CLUSTERS: Record<ClusterName, Cluster> = {
  localnet: {
    name: "localnet",
    label: "Localnet",
    rpcUrl: "http://127.0.0.1:8899",
    // Surfpool forks mainnet, so the real USDC mint exists on the local validator.
    usdcMint: new PublicKey("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"),
    isLocal: true,
  },
  devnet: {
    name: "devnet",
    label: "Devnet",
    rpcUrl: "https://api.devnet.solana.com",
    usdcMint: new PublicKey("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"),
    isLocal: false,
  },
};

function resolveCluster(): Cluster {
  const name = process.env.NEXT_PUBLIC_SOLANA_CLUSTER ?? "localnet";
  if (!(name in CLUSTERS)) {
    throw new Error(
      `Unknown NEXT_PUBLIC_SOLANA_CLUSTER "${name}". Use "localnet" or "devnet".`,
    );
  }
  const cluster = CLUSTERS[name as ClusterName];
  return {
    ...cluster,
    rpcUrl: process.env.NEXT_PUBLIC_RPC_URL ?? cluster.rpcUrl,
  };
}

export const cluster = resolveCluster();
