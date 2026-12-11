"use client";

import { WalletReadyState } from "@solana/wallet-adapter-base";
import { useWallet, type Wallet } from "@solana/wallet-adapter-react";
import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

function isUsable(wallet: Wallet): boolean {
  return (
    wallet.readyState === WalletReadyState.Installed ||
    wallet.readyState === WalletReadyState.Loadable
  );
}

export function ConnectWalletDialog() {
  const { wallets, select } = useWallet();
  const [open, setOpen] = useState(false);
  const usable = wallets.filter(isUsable);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Connect wallet</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect a wallet</DialogTitle>
          <DialogDescription>
            {usable.length > 0
              ? "Your wallet signs every step. PayPulse never holds your keys or your money."
              : "No Solana wallet found in this browser. Install Phantom or Solflare, then reload this page."}
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-2">
          {usable.map((wallet) => (
            <li key={wallet.adapter.name}>
              <Button
                variant="outline"
                size="lg"
                className="w-full justify-start"
                onClick={() => {
                  select(wallet.adapter.name);
                  setOpen(false);
                }}
              >
                <Image
                  src={wallet.adapter.icon}
                  alt=""
                  width={24}
                  height={24}
                  unoptimized
                  data-icon="inline-start"
                  className="rounded-full"
                />
                {wallet.adapter.name}
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
