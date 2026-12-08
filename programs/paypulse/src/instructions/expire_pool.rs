use anchor_lang::prelude::*;

use crate::constants::POOL_SEED;
use crate::errors::PayPulseError;
use crate::state::{Pool, PoolStatus};

#[derive(Accounts)]
pub struct ExpirePool<'info> {
    pub caller: Signer<'info>,

    #[account(
        mut,
        seeds = [POOL_SEED, pool.organizer.as_ref(), &pool.pool_id.to_le_bytes()],
        bump = pool.bump
    )]
    pub pool: Account<'info, Pool>,
}

impl ExpirePool<'_> {
    pub fn expire_pool(&mut self) -> Result<()> {
        require!(self.pool.is_funding(), PayPulseError::PoolNotFunding);

        let now = Clock::get()?.unix_timestamp;
        require!(
            self.pool.deadline_reached(now),
            PayPulseError::DeadlineNotReached
        );
        require!(
            !self.pool.is_fully_funded(),
            PayPulseError::TargetAlreadyReached
        );

        self.pool.status = PoolStatus::Expired;

        Ok(())
    }
}
