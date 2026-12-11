use anchor_lang::prelude::*;

#[error_code]
pub enum PayPulseError {
    #[msg("Target amount must be greater than zero.")]
    InvalidTargetAmount,

    #[msg("Deadline must be in the future.")]
    DeadlineInPast,

    #[msg("Contribution amount must be greater than zero.")]
    ZeroContributionAmount,

    #[msg("Payment pool is not currently in an active funding state.")]
    PoolNotFunding,

    #[msg("The deadline for this payment pool has already passed.")]
    PoolDeadlinePassed,

    #[msg("Contribution exceeds the remaining required amount to reach target.")]
    ContributionExceedsTarget,

    #[msg("Only the designated recipient can settle this pool.")]
    UnauthorizedRecipient,

    #[msg("Funding target has not been reached yet.")]
    TargetNotReached,

    #[msg("Pool deadline has not yet arrived.")]
    DeadlineNotReached,

    #[msg("A fully funded pool can only be expired 7 days after its deadline.")]
    GracePeriodNotOver,

    #[msg("Only the contributor can claim a refund for their own deposit.")]
    UnauthorizedContributor,

    #[msg("Refunds can only be claimed on expired pools.")]
    PoolNotExpired,

    #[msg("No refundable balance found or refund has already been claimed.")]
    NothingToRefund,

    #[msg("Arithmetic overflow.")]
    MathOverflow,

    #[msg("Pool title must not be empty.")]
    EmptyTitle,

    #[msg("Pool title is longer than 64 bytes.")]
    TitleTooLong,

    #[msg("Pools can only be opened in USDC.")]
    UnsupportedMint,

    #[msg("Contribution is below the 1 USDC minimum and is not the exact remaining amount.")]
    ContributionBelowMinimum,

    #[msg("Contribution note is longer than 80 bytes.")]
    NoteTooLong,
}
