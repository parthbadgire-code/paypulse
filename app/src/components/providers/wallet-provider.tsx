"use client";

import {
  ConnectionProvider,
  WalletProvider as AdapterWalletProvider,
} from "@solana/wallet-adapter-react";
import { type ReactNode, useMemo } from "react";
import { cluster } from "@/config/cluster";
import { TEST_WALLET_OWNERS } from "@/config/test-wallets";
import { LocalKeypairWalletAdapter } from "@/lib/wallet/local-keypair-adapter";

/**
 * Installed wallets such as Phantom and Solflare register themselves through
 * the Wallet Standard, so only the localnet test wallets are listed here.
 */
export function WalletProvider({ children }: { children: ReactNode }) {
  const wallets = useMemo(
    () =>
      cluster.isLocal
        ? TEST_WALLET_OWNERS.map(
            (owner) => new LocalKeypairWalletAdapter(owner),
          )
        : [],
    [],
  );

  return (
    <ConnectionProvider
      endpoint={cluster.rpcUrl}
      config={{ commitment: "confirmed" }}
    >
      <AdapterWalletProvider wallets={wallets} autoConnect>
        {children}
      </AdapterWalletProvider>
    </ConnectionProvider>
  );
}
