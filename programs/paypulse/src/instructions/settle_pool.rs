use anchor_lang::prelude::*;
use anchor_spl::token::{transfer, Token, TokenAccount, Transfer};

use crate::constants::{POOL_SEED, VAULT_SEED};
use crate::errors::PayPulseError;
use crate::state::{Pool, PoolStatus};

#[derive(Accounts)]
pub struct SettlePool<'info> {
    #[account(
        mut,
        constraint = recipient.key() == pool.recipient @ PayPulseError::UnauthorizedRecipient
    )]
    pub recipient: Signer<'info>,

    #[account(
        mut,
        seeds = [POOL_SEED, pool.organizer.as_ref(), &pool.pool_id.to_le_bytes()],
        bump = pool.bump
    )]
    pub pool: Account<'info, Pool>,

    #[account(
        mut,
        seeds = [VAULT_SEED, pool.key().as_ref()],
        bump = pool.vault_bump,
        constraint = pool_vault.mint == pool.usdc_mint
    )]
    pub pool_vault: Account<'info, TokenAccount>,

    #[account(
        mut,
        constraint = recipient_usdc.mint == pool.usdc_mint,
        constraint = recipient_usdc.owner == recipient.key()
    )]
    pub recipient_usdc: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

impl SettlePool<'_> {
    pub fn settle_pool(&mut self) -> Result<()> {
        require!(self.pool.is_funding(), PayPulseError::PoolNotFunding);
        require!(self.pool.is_fully_funded(), PayPulseError::TargetNotReached);

        self.pay_recipient(self.pool.total_contributed)?;
        self.pool.status = PoolStatus::Settled;

        Ok(())
    }

    fn pay_recipient(&self, amount: u64) -> Result<()> {
        let pool_id = self.pool.pool_id.to_le_bytes();
        let signer_seeds: &[&[&[u8]]] = &[&[
            POOL_SEED,
            self.pool.organizer.as_ref(),
            &pool_id,
            &[self.pool.bump],
        ]];

        let accounts = Transfer {
            from: self.pool_vault.to_account_info(),
            to: self.recipient_usdc.to_account_info(),
            authority: self.pool.to_account_info(),
        };

        transfer(
            CpiContext::new_with_signer(
                self.token_program.to_account_info(),
                accounts,
                signer_seeds,
            ),
            amount,
        )
    }
}
