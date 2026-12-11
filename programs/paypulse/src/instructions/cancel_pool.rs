use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token};

use crate::constants::{POOL_SEED, VAULT_SEED};
use crate::custody::close_vault;
use crate::errors::PayPulseError;
use crate::events::PoolCancelled;
use crate::state::{Pool, PoolStatus};

#[derive(Accounts)]
pub struct CancelPool<'info> {
    #[account(mut)]
    pub organizer: Signer<'info>,

    #[account(
        mut,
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

    // Writable because closing the vault burns anything sent to it outside a
    // deposit.
    #[account(mut, address = pool.usdc_mint)]
    pub usdc_mint: Account<'info, Mint>,

    pub token_program: Program<'info, Token>,
}

impl CancelPool<'_> {
    /// Withdraws a pool nobody has paid into, whether it is still funding or
    /// has expired empty. There is no money to move, only the vault's rent to
    /// return.
    ///
    /// The pool account is deliberately not closed. Its address is derived
    /// from the organizer and the pool id, so closing it would let the
    /// organizer open a pool with a different recipient, target or deadline
    /// at an address people have already been given.
    pub fn cancel_pool(&mut self) -> Result<()> {
        require!(
            self.pool.status != PoolStatus::Cancelled,
            PayPulseError::PoolAlreadyCancelled
        );
        require!(
            self.pool.total_contributed == 0,
            PayPulseError::PoolHasContributions
        );

        close_vault(
            &self.pool,
            &self.pool_vault,
            &self.usdc_mint,
            &self.organizer,
            &self.token_program,
        )?;
        self.pool.status = PoolStatus::Cancelled;

        emit!(PoolCancelled {
            pool: self.pool.key(),
            organizer: self.organizer.key(),
        });

        Ok(())
    }
}
