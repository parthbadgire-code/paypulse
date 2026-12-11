use anchor_lang::prelude::*;

use crate::constants::{CONTRIBUTION_SEED, POOL_SEED};
use crate::errors::PayPulseError;
use crate::state::{ContributionRecord, Pool, PoolStatus};

#[derive(Accounts)]
pub struct CloseRecord<'info> {
    #[account(mut)]
    pub contributor: Signer<'info>,

    #[account(
        seeds = [POOL_SEED, pool.organizer.as_ref(), &pool.pool_id.to_le_bytes()],
        bump = pool.bump
    )]
    pub pool: Account<'info, Pool>,

    #[account(
        mut,
        close = contributor,
        seeds = [
            CONTRIBUTION_SEED,
            pool.key().as_ref(),
            contribution_record.contributor.as_ref()
        ],
        bump = contribution_record.bump,
        has_one = contributor @ PayPulseError::ContributorMismatch
    )]
    pub contribution_record: Account<'info, ContributionRecord>,
}

impl CloseRecord<'_> {
    /// Returns the rent of a contributor's record once their pool has paid
    /// out. No money moves: the deposit already went to the recipient.
    ///
    /// The contributor signs, because the record is also their proof of
    /// having paid in, and giving it up is theirs to decide.
    pub fn close_record(&mut self) -> Result<()> {
        require!(
            self.pool.status == PoolStatus::Settled,
            PayPulseError::PoolNotSettled
        );

        Ok(())
    }
}
