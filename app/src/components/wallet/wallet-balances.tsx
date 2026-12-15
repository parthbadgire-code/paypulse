"use client";

import NumberFlow from "@number-flow/react";
import { LAMPORTS_PER_SOL } from "@solana/web3.js";
import Image from "next/image";
import { useSolBalance } from "@/hooks/use-sol-balance";
import { useUsdcBalance } from "@/hooks/use-usdc-balance";
import { usdc } from "@/lib/usdc";

/** The SOL and USDC the connected wallet holds, each next to its token's icon. */
export function WalletBalances() {
  const { data: lamports } = useSolBalance();
  const { data: baseUnits } = useUsdcBalance();

  return (
    <span className="flex items-center gap-2 sm:gap-3">
      <Balance
        symbol="SOL"
        icon="/tokens/sol.svg"
        value={lamports === undefined ? null : lamports / LAMPORTS_PER_SOL}
      />
      <Balance
        symbol="USDC"
        icon="/tokens/usdc.svg"
        value={
          baseUnits === undefined ? null : Number(baseUnits) / Number(usdc(1))
        }
      />
    </span>
  );
}

function Balance({
  symbol,
  icon,
  value,
}: {
  symbol: string;
  icon: string;
  /** Null until it is known. */
  value: number | null;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <Image src={icon} alt="" width={16} height={16} className="size-4" />
      {value === null ? (
        "–"
      ) : (
        <NumberFlow
          value={value}
          locales="en-US"
          // Rounded down, so it never shows more than the wallet can spend.
          format={{
            maximumFractionDigits: decimalsFor(value),
            roundingMode: "trunc",
          }}
          className="amount"
        />
      )}
      <span className="sr-only">{symbol}</span>
    </span>
  );
}

/** Keeps a balance short enough for a phone's header without hiding a small one. */
function decimalsFor(value: number): number {
  if (value < 1) return 3;
  return value < 1_000 ? 2 : 0;
}
