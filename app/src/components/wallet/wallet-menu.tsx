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
import { cluster } from "@/config/cluster";
import { useTestFunds } from "@/hooks/use-test-funds";
import { useUsdcBalance } from "@/hooks/use-usdc-balance";
import { shortAddress } from "@/lib/format";
import { formatUsdc } from "@/lib/usdc";

export function WalletMenu({ address }: { address: PublicKey }) {
  const { disconnect } = useWallet();
  const { data: balance } = useUsdcBalance();
  const testFunds = useTestFunds();

  async function copyAddress() {
    await navigator.clipboard.writeText(address.toBase58());
    toast.success("Wallet address copied.");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" className="font-mono">
          {shortAddress(address)}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="amount">
          {balance === undefined
            ? "Loading balance"
            : `${formatUsdc(balance)} USDC`}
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
              <a
                href="https://faucet.circle.com/"
                target="_blank"
                rel="noreferrer"
              >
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
