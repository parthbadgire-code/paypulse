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

/** Said wherever one wallet pays to send other people their money back. */
const REFUND_COST =
  "You pay the network fee, and about 0.002 SOL for anyone who no longer has a USDC account.";

/** What each signature will do, said before the wallet asks for it. */
export const poolActions = {
  contribute: {
    label: "Put in",
    joinLabel: "Join and put in",
    notePlaceholder: "Add a note to your payment (optional)",
    preview:
      "After you sign, this moves from your wallet into the vault. If the pool misses its deadline, it comes back to you.",
    joinPreview: (group: string) =>
      `After you sign, you join ${group} and this moves from your wallet into the vault. If the pool misses its deadline, it comes back to you.`,
  },
  settle: (pool: Pool) => ({
    label: `Collect ${formatUsdc(pool.raised)} USDC`,
    preview: `The pool is full. After you sign, all ${formatUsdc(pool.raised)} USDC moves from the vault to your wallet in one transaction.`,
  }),
  expire: (pool: Pool, uncollected: boolean) => {
    if (pool.raised === 0n) {
      return {
        label: "Mark expired",
        preview:
          "The deadline passed with nothing in the pool. After you sign, it closes for good.",
        success: "Pool marked expired.",
      };
    }
    const reason = uncollected
      ? "The recipient has not collected this pool in the 7 days since its deadline."
      : `The deadline passed at ${formatUsdc(pool.raised)} of ${formatUsdc(pool.target)} USDC.`;
    return {
      label: `Close the pool and send back ${formatUsdc(pool.raised)} USDC`,
      preview: `${reason} After you sign, the pool closes for good and every deposit goes back to the wallet that paid it. ${REFUND_COST}`,
      success: "Pool closed. Everyone has their money back.",
    };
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
    preview: `After you sign, every deposit still in the vault goes back to the wallet that paid it. None of the money can come to you. ${REFUND_COST}`,
  }),
  closeRecord: {
    label: "Take back your storage deposit",
    preview:
      "This pool paid out. Recording your payment cost you about 0.0015 SOL. After you sign, that SOL returns to your wallet and the pool no longer shows as one you paid into.",
  },
  share: {
    label: "Share",
    /** `closes`: when collecting stops, already formatted, or null once it has. */
    text: (pool: Pool, closes: string | null) =>
      closes
        ? `“${pool.title}” is at ${formatUsdc(pool.raised)} of ${formatUsdc(pool.target)} USDC and closes ${closes}. Pay in here:`
        : `“${pool.title}” on PayPulse:`,
  },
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
