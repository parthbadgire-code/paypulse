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

    #[msg("A refund can only be paid to the contributor who made the deposit.")]
    ContributorMismatch,

    #[msg("Refunds can only be claimed on expired pools.")]
    PoolNotExpired,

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

    #[msg("Only the organizer can cancel this pool.")]
    UnauthorizedOrganizer,

    #[msg("A pool that holds contributions cannot be cancelled.")]
    PoolHasContributions,

    #[msg("This pool has already been cancelled.")]
    PoolAlreadyCancelled,

    #[msg("A contribution record can only be closed after its pool has paid out.")]
    PoolNotSettled,

    #[msg("A refund sent for someone else must go to their associated USDC account.")]
    RefundAccountNotAssociated,

    #[msg("Group name must not be empty.")]
    EmptyGroupName,

    #[msg("Group name is longer than 64 bytes.")]
    GroupNameTooLong,

    #[msg("Only members of the group can do this.")]
    NotGroupMember,

    #[msg("This invite is not valid for the group.")]
    InvalidInvite,

    #[msg("Only the wallet that created the group can replace its invite.")]
    UnauthorizedCreator,
}
