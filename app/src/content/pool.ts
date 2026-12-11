import { formatUsdc } from "@/lib/usdc";
import type { Pool } from "@/lib/program/pool";

/** What each signature will do, said before the wallet asks for it. */
export const poolActions = {
  contribute: {
    label: "Put in",
    preview:
      "After you sign, this moves from your wallet into the vault. If the pool misses its deadline, you take it back.",
  },
  settle: (pool: Pool) => ({
    label: `Collect ${formatUsdc(pool.raised)} USDC`,
    preview: `The pool is full. After you sign, all ${formatUsdc(pool.raised)} USDC moves from the vault to your wallet in one transaction.`,
  }),
  expire: (pool: Pool) => ({
    label: "Mark expired",
    preview: `The deadline passed at ${formatUsdc(pool.raised)} of ${formatUsdc(pool.target)} USDC. After you sign, the pool closes for good and everyone can take their money back.`,
  }),
  refund: (amount: bigint) => ({
    label: `Take back ${formatUsdc(amount)} USDC`,
    preview: `After you sign, your ${formatUsdc(amount)} USDC moves from the vault back to this wallet.`,
  }),
} as const;
