"use client";

import NumberFlow from "@number-flow/react";
import { usdc } from "@/lib/usdc";

const WHOLE = { maximumFractionDigits: 0 };
const WITH_CENTS = { minimumFractionDigits: 2, maximumFractionDigits: 6 };

/** A USDC amount whose digits roll to each new value, written as `formatUsdc` writes it. */
export function AnimatedUsdc({ amount }: { amount: bigint }) {
  return (
    <NumberFlow
      value={Number(amount) / Number(usdc(1))}
      locales="en-US"
      format={amount % usdc(1) === 0n ? WHOLE : WITH_CENTS}
      className="amount"
    />
  );
}
