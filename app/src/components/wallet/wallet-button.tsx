"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { ConnectWalletDialog } from "./connect-wallet-dialog";
import { WalletMenu } from "./wallet-menu";

/** Connect when there is no wallet, the account menu when there is one. */
export function WalletButton() {
  const { publicKey } = useWallet();
  return publicKey ? (
    <WalletMenu address={publicKey} />
  ) : (
    <ConnectWalletDialog />
  );
}
