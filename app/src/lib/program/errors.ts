import { AnchorError } from "@coral-xyz/anchor";

/** The program's error codes in words a person can act on. */
const PROGRAM_ERRORS: Record<string, string> = {
  InvalidTargetAmount: "The target has to be more than zero.",
  DeadlineInPast: "The deadline has to be in the future.",
  ZeroContributionAmount: "Enter an amount above zero.",
  PoolNotFunding: "This pool is already closed.",
  PoolDeadlinePassed:
    "The deadline has passed, so this pool no longer takes contributions.",
  ContributionExceedsTarget: "That is more than the pool still needs.",
  UnauthorizedRecipient: "Only the recipient's wallet can collect this pool.",
  TargetNotReached: "The pool is not full yet.",
  DeadlineNotReached: "The deadline has not passed yet.",
  GracePeriodNotOver:
    "This pool is full. Only the recipient can close it until 7 days after the deadline.",
  ContributorMismatch: "A refund can only go to the wallet that paid it in.",
  PoolNotExpired: "Refunds open once the pool has been marked expired.",
  MathOverflow: "That amount is too large for this pool.",
  EmptyTitle: "Give the pool a title.",
  TitleTooLong: "That title is too long. Shorten it a little.",
  UnsupportedMint: "Pools can only be opened in USDC.",
  ContributionBelowMinimum:
    "The smallest contribution is 1 USDC, unless it is exactly what the pool still needs.",
  NoteTooLong: "That note is too long. Shorten it a little.",
  UnauthorizedOrganizer: "Only the wallet that opened this pool can cancel it.",
  PoolHasContributions:
    "Someone has paid into this pool, so it can no longer be cancelled.",
  PoolAlreadyCancelled: "This pool has already been cancelled.",
  PoolNotSettled:
    "The storage deposit can be taken back once the pool has paid out.",
  RefundAccountNotAssociated:
    "A refund you send for someone else can only go to their main USDC account.",
  EmptyGroupName: "Give the group a name.",
  GroupNameTooLong: "That name is too long. Shorten it a little.",
  NotGroupMember:
    "Only members of this group can do that. Ask someone in it for the invite link.",
  InvalidInvite: "This invite link no longer works. Ask for a new one.",
  UnauthorizedCreator:
    "Only the wallet that created the group can replace its invite link.",
  // Anchor's own error for a contribution record that is gone or never existed.
  AccountNotInitialized:
    "There is nothing to refund here. It may already have been sent back.",
};

const FALLBACK = "The transaction did not go through. Nothing was moved.";

/** Turns anything thrown while sending a transaction into one plain sentence. */
export function describeError(error: unknown): string {
  if (error instanceof AnchorError) {
    const { errorCode, errorMessage, origin } = error.error;
    // A wallet outside the group has no membership account to show.
    const code =
      errorCode.code === "AccountNotInitialized" && origin === "membership"
        ? "NotGroupMember"
        : errorCode.code;
    return PROGRAM_ERRORS[code] ?? errorMessage;
  }
  if (!(error instanceof Error)) return FALLBACK;

  const message = error.message.toLowerCase();
  if (message.includes("rejected") || message.includes("cancel")) {
    return "You cancelled the request in your wallet. Nothing was moved.";
  }
  if (message.includes("insufficient funds")) {
    return "This wallet does not hold enough USDC for that.";
  }
  if (message.includes("insufficient lamports") || message.includes("debit")) {
    return "This wallet needs a little SOL to pay the network fee.";
  }
  if (message.includes("failed to fetch") || message.includes("networkerror")) {
    return "Could not reach the Solana network. Check the connection and try again.";
  }
  return FALLBACK;
}
