use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

use crate::constants::{POOL_SEED, VAULT_SEED};
use crate::custody::{close_vault, pay_from_vault};
use crate::errors::PayPulseError;
use crate::events::PoolSettled;
use crate::state::{Pool, PoolStatus};

#[derive(Accounts)]
pub struct SettlePool<'info> {
    pub recipient: Signer<'info>,

    /// CHECK: Only receives the vault's rent, which it paid when it opened the pool.
    #[account(mut, address = pool.organizer)]
    pub organizer: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [POOL_SEED, pool.organizer.as_ref(), &pool.pool_id.to_le_bytes()],
        bump = pool.bump,
        has_one = recipient @ PayPulseError::UnauthorizedRecipient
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

    #[account(
        mut,
        token::mint = pool.usdc_mint,
        token::authority = recipient
    )]
    pub recipient_usdc: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

impl SettlePool<'_> {
    pub fn settle_pool(&mut self) -> Result<()> {
        require!(self.pool.is_funding(), PayPulseError::PoolNotFunding);
        require!(self.pool.is_fully_funded(), PayPulseError::TargetNotReached);

        let amount = self.pool.total_contributed;
        pay_from_vault(
            &self.pool,
            &self.pool_vault,
            &self.recipient_usdc,
            &self.token_program,
            amount,
        )?;
        close_vault(
            &self.pool,
            &self.pool_vault,
            &self.usdc_mint,
            &self.organizer,
            &self.token_program,
        )?;
        self.pool.status = PoolStatus::Settled;

        emit!(PoolSettled {
            pool: self.pool.key(),
            recipient: self.pool.recipient,
            amount,
        });

        Ok(())
    }
}
