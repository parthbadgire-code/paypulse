use anchor_lang::prelude::*;
use anchor_spl::token::{transfer, Token, TokenAccount, Transfer};

use crate::constants::{CONTRIBUTION_SEED, MAX_NOTE_LEN, MIN_CONTRIBUTION, POOL_SEED, VAULT_SEED};
use crate::errors::PayPulseError;
use crate::events::ContributionMade;
use crate::state::{ContributionRecord, Member, Pool};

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

    /// Proves the contributor belongs to the pool's group.
    #[account(
        constraint = membership.proves(contributor.key(), pool.group)
            @ PayPulseError::NotGroupMember
    )]
    pub membership: Account<'info, Member>,

    /// CHECK: The pool's vault, pinned by its seeds. See `custody`.
    #[account(
        mut,
        seeds = [VAULT_SEED, pool.key().as_ref()],
        bump = pool.vault_bump
    )]
    pub pool_vault: UncheckedAccount<'info>,

    #[account(
        mut,
        token::mint = pool.usdc_mint,
        token::authority = contributor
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
    pub fn contribute(&mut self, amount: u64, note: String, bumps: &ContributeBumps) -> Result<()> {
        require!(amount > 0, PayPulseError::ZeroContributionAmount);
        require!(
            note.len() <= MAX_NOTE_LEN as usize,
            PayPulseError::NoteTooLong
        );
        require!(self.pool.is_funding(), PayPulseError::PoolNotFunding);

        let now = Clock::get()?.unix_timestamp;
        require!(
            !self.pool.deadline_reached(now),
            PayPulseError::PoolDeadlinePassed
        );
        let remaining = self.pool.remaining_amount();
        require!(
            amount <= remaining,
            PayPulseError::ContributionExceedsTarget
        );
        require!(
            amount >= MIN_CONTRIBUTION || amount == remaining,
            PayPulseError::ContributionBelowMinimum
        );

        self.deposit(amount)?;

        let pool = &mut self.pool;
        pool.total_contributed = pool
            .total_contributed
            .checked_add(amount)
            .ok_or(PayPulseError::MathOverflow)?;

        let record = &mut self.contribution_record;
        record.pool = pool.key();
        record.contributor = self.contributor.key();
        record.amount = record
            .amount
            .checked_add(amount)
            .ok_or(PayPulseError::MathOverflow)?;
        record.bump = bumps.contribution_record;

        emit!(ContributionMade {
            pool: pool.key(),
            contributor: record.contributor,
            amount,
            note,
            contributor_total: record.amount,
            pool_total: pool.total_contributed,
        });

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
