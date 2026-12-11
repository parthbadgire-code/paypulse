use anchor_lang::prelude::*;
use anchor_spl::token::Token;

use crate::constants::{POOL_SEED, VAULT_SEED};
use crate::custody::close_vault_if_empty;
use crate::errors::PayPulseError;
use crate::events::PoolCancelled;
use crate::state::Pool;

#[derive(Accounts)]
pub struct CancelPool<'info> {
    #[account(mut)]
    pub organizer: Signer<'info>,

    #[account(
        mut,
        close = organizer,
        seeds = [POOL_SEED, pool.organizer.as_ref(), &pool.pool_id.to_le_bytes()],
        bump = pool.bump,
        has_one = organizer @ PayPulseError::UnauthorizedOrganizer
    )]
    pub pool: Account<'info, Pool>,

    /// CHECK: The pool's vault, pinned by its seeds. See `custody`.
    #[account(
        mut,
        seeds = [VAULT_SEED, pool.key().as_ref()],
        bump = pool.vault_bump
    )]
    pub pool_vault: UncheckedAccount<'info>,

    pub token_program: Program<'info, Token>,
}

impl CancelPool<'_> {
    /// Removes a pool nobody has paid into, whether it is still funding or
    /// has expired empty. There is no money to move, only rent to return.
    pub fn cancel_pool(&mut self) -> Result<()> {
        require!(
            self.pool.total_contributed == 0,
            PayPulseError::PoolHasContributions
        );

        close_vault_if_empty(
            &self.pool,
            &self.pool_vault,
            &self.organizer,
            &self.token_program,
        )?;

        emit!(PoolCancelled {
            pool: self.pool.key(),
            organizer: self.organizer.key(),
        });

        Ok(())
    }
}
