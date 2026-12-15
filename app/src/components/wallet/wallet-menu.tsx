"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import type { PublicKey } from "@solana/web3.js";
import { CopyIcon, DropletsIcon, LogOutIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cluster, USDC_FAUCET_URL } from "@/config/cluster";
import { useTestFunds } from "@/hooks/use-test-funds";
import { shortAddress } from "@/lib/format";
import { WalletBalances } from "./wallet-balances";

/** The wallet's balances and address, opening its menu. Phones have no room for the address. */
export function WalletMenu({ address }: { address: PublicKey }) {
  const { disconnect } = useWallet();
  const testFunds = useTestFunds();

  async function copyAddress() {
    await navigator.clipboard.writeText(address.toBase58());
    toast.success("Wallet address copied.");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="secondary"
          className="max-sm:px-2.5 max-sm:text-xs sm:gap-3"
        >
          <WalletBalances />
          <span className="font-mono max-sm:sr-only">
            {shortAddress(address)}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="font-mono">
          {shortAddress(address)}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={copyAddress}>
            <CopyIcon />
            Copy address
          </DropdownMenuItem>
          {cluster.isLocal ? (
            <DropdownMenuItem
              disabled={testFunds.isPending}
              onSelect={() => testFunds.mutate()}
            >
              <DropletsIcon />
              Get 1,000 test USDC
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem asChild>
              <a href={USDC_FAUCET_URL} target="_blank" rel="noreferrer">
                <DropletsIcon />
                Get devnet USDC
              </a>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => disconnect()}>
            <LogOutIcon />
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
