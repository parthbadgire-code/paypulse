use anchor_lang::prelude::*;
use anchor_spl::token::{transfer, Token, TokenAccount, Transfer};

use crate::constants::{CONTRIBUTION_SEED, POOL_SEED, VAULT_SEED};
use crate::errors::PayPulseError;
use crate::state::{ContributionRecord, Pool};

#[derive(Accounts)]
pub struct Contribute<'info> {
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
        init_if_needed,
        payer = contributor,
        space = 8 + ContributionRecord::INIT_SPACE,
        seeds = [CONTRIBUTION_SEED, pool.key().as_ref(), contributor.key().as_ref()],
        bump
    )]
    pub contribution_record: Account<'info, ContributionRecord>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

impl Contribute<'_> {
    pub fn contribute(&mut self, amount: u64, bumps: &ContributeBumps) -> Result<()> {
        require!(amount > 0, PayPulseError::ZeroContributionAmount);
        require!(self.pool.is_funding(), PayPulseError::PoolNotFunding);

        let now = Clock::get()?.unix_timestamp;
        require!(
            !self.pool.deadline_reached(now),
            PayPulseError::PoolDeadlinePassed
        );
        require!(
            amount <= self.pool.remaining_amount(),
            PayPulseError::ContributionExceedsTarget
        );

        self.deposit(amount)?;

        let pool = &mut self.pool;
        pool.total_contributed = pool
            .total_contributed
            .checked_add(amount)
            .ok_or(PayPulseError::ContributionExceedsTarget)?;

        let record = &mut self.contribution_record;
        record.pool = pool.key();
        record.contributor = self.contributor.key();
        record.amount = record.amount.checked_add(amount).unwrap();
        record.refunded = false;
        record.bump = bumps.contribution_record;

        Ok(())
    }

    fn deposit(&self, amount: u64) -> Result<()> {
        let accounts = Transfer {
            from: self.contributor_usdc.to_account_info(),
            to: self.pool_vault.to_account_info(),
            authority: self.contributor.to_account_info(),
        };

        transfer(
            CpiContext::new(self.token_program.to_account_info(), accounts),
            amount,
        )
    }
}
