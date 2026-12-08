use anchor_lang::prelude::*;
use anchor_spl::token::{transfer, Token, TokenAccount, Transfer};

use crate::constants::{CONTRIBUTION_SEED, POOL_SEED, VAULT_SEED};
use crate::errors::PayPulseError;
use crate::state::{ContributionRecord, Pool, PoolStatus};

#[derive(Accounts)]
pub struct ClaimRefund<'info> {
    #[account(mut)]
    pub contributor: Signer<'info>,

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
        constraint = contributor_usdc.mint == pool.usdc_mint,
        constraint = contributor_usdc.owner == contributor.key()
    )]
    pub contributor_usdc: Account<'info, TokenAccount>,

    #[account(
        mut,
        seeds = [CONTRIBUTION_SEED, pool.key().as_ref(), contributor.key().as_ref()],
        bump = contribution_record.bump,
        constraint = contribution_record.contributor == contributor.key() @ PayPulseError::UnauthorizedContributor
    )]
    pub contribution_record: Account<'info, ContributionRecord>,

    pub token_program: Program<'info, Token>,
}

impl ClaimRefund<'_> {
    pub fn claim_refund(&mut self) -> Result<()> {
        require!(
            self.pool.status == PoolStatus::Expired,
            PayPulseError::PoolNotExpired
        );
        require!(
            self.contribution_record.is_refundable(),
            PayPulseError::NothingToRefund
        );

        let amount = self.contribution_record.amount;
        self.pay_contributor(amount)?;

        self.contribution_record.refunded = true;
        self.pool.total_refunded = self
            .pool
            .total_refunded
            .checked_add(amount)
            .ok_or(PayPulseError::NothingToRefund)?;

        Ok(())
    }

    fn pay_contributor(&self, amount: u64) -> Result<()> {
        let pool_id = self.pool.pool_id.to_le_bytes();
        let signer_seeds: &[&[&[u8]]] = &[&[
            POOL_SEED,
            self.pool.organizer.as_ref(),
            &pool_id,
            &[self.pool.bump],
        ]];

        let accounts = Transfer {
            from: self.pool_vault.to_account_info(),
            to: self.contributor_usdc.to_account_info(),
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
