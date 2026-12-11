import type { Pool, PoolPhase } from "@/lib/program/pool";
import { formatUsdc } from "@/lib/usdc";

/** What each phase is called wherever a pool's state is shown. */
export const phaseLabels: Record<PoolPhase, string> = {
  open: "Collecting",
  full: "Full",
  overdue: "Past deadline",
  settled: "Paid out",
  expired: "Expired",
  cancelled: "Cancelled",
};

/** What each signature will do, said before the wallet asks for it. */
export const poolActions = {
  contribute: {
    label: "Put in",
    notePlaceholder: "Say what it is for (optional)",
    preview:
      "After you sign, this moves from your wallet into the vault. If the pool misses its deadline, it comes back to you.",
  },
  settle: (pool: Pool) => ({
    label: `Collect ${formatUsdc(pool.raised)} USDC`,
    preview: `The pool is full. After you sign, all ${formatUsdc(pool.raised)} USDC moves from the vault to your wallet in one transaction.`,
  }),
  expire: (pool: Pool, uncollected: boolean) =>
    uncollected
      ? {
          label: "Open refunds",
          preview:
            "The recipient has not collected this pool in the 7 days since its deadline. After you sign, it closes for good and everyone gets their money back.",
        }
      : {
          label: "Mark expired",
          preview: `The deadline passed at ${formatUsdc(pool.raised)} of ${formatUsdc(pool.target)} USDC. After you sign, the pool closes for good and refunds open.`,
        },
  refund: (amount: bigint) => ({
    label: `Take back ${formatUsdc(amount)} USDC`,
    preview: `After you sign, your ${formatUsdc(amount)} USDC moves from the vault back to this wallet.`,
  }),
  refundAll: (amount: bigint, wallets: number) => ({
    label:
      wallets === 1
        ? `Send back ${formatUsdc(amount)} USDC`
        : `Send back ${formatUsdc(amount)} USDC to ${wallets} wallets`,
    preview:
      "After you sign, every deposit still in the vault goes back to the wallet that paid it. You only pay the network fee. None of the money can come to you.",
  }),
  cancel: {
    label: "Cancel pool",
    title: "Cancel this pool?",
    description:
      "Nobody has paid in, so no money moves. The pool closes for good and leaves the list. Anyone who opens its link will see that it was cancelled.",
    confirm: "Cancel pool",
    dismiss: "Keep it",
  },
  calendar: {
    label: "Add to calendar",
    summary: (title: string) => `“${title}” pool closes`,
    description:
      "Last moment to pay into the pool. After this, a pool that is not full gives everyone their money back.",
  },
} as const;
