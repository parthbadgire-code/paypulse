use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

use crate::constants::{CONTRIBUTION_SEED, POOL_SEED, VAULT_SEED};
use crate::custody::{close_vault, pay_from_vault};
use crate::errors::PayPulseError;
use crate::events::RefundClaimed;
use crate::state::{ContributionRecord, Pool, PoolStatus};

#[derive(Accounts)]
pub struct ClaimRefund<'info> {
    /// Whoever sends the refund. It can be anyone, because the money can only
    /// go to the contributor.
    pub caller: Signer<'info>,

    /// CHECK: Only receives. `has_one` on the record proves it made the deposit.
    #[account(mut)]
    pub contributor: UncheckedAccount<'info>,

    /// CHECK: Only receives the vault's rent when the last refund empties it.
    #[account(mut, address = pool.organizer)]
    pub organizer: UncheckedAccount<'info>,

    #[account(
        mut,
        seeds = [POOL_SEED, pool.organizer.as_ref(), &pool.pool_id.to_le_bytes()],
        bump = pool.bump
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

    // Seeded from the stored contributor, so passing one wallet's record with
    // another wallet as the destination is refused with `ContributorMismatch`.
    // Closing the record returns its rent to the contributor and makes a
    // second refund impossible.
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

    // Any USDC account the contributor owns, not only their associated one.
    // If that one is ever unusable, the deposit can still be returned to
    // another account of theirs.
    #[account(
        mut,
        token::mint = pool.usdc_mint,
        token::authority = contributor
    )]
    pub contributor_usdc: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

impl ClaimRefund<'_> {
    pub fn claim_refund(&mut self) -> Result<()> {
        require!(
            self.pool.status == PoolStatus::Expired,
            PayPulseError::PoolNotExpired
        );

        let amount = self.contribution_record.amount;
        pay_from_vault(
            &self.pool,
            &self.pool_vault,
            &self.contributor_usdc,
            &self.token_program,
            amount,
        )?;
        self.pool.total_refunded = self
            .pool
            .total_refunded
            .checked_add(amount)
            .ok_or(PayPulseError::MathOverflow)?;

        // The last refund leaves nothing owed, so the vault can go.
        if self.pool.total_refunded == self.pool.total_contributed {
            close_vault(
                &self.pool,
                &self.pool_vault,
                &self.usdc_mint,
                &self.organizer,
                &self.token_program,
            )?;
        }

        emit!(RefundClaimed {
            pool: self.pool.key(),
            contributor: self.contributor.key(),
            amount,
        });

        Ok(())
    }
}
