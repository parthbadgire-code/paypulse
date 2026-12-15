use anchor_lang::prelude::*;
use anchor_spl::token::{Mint, Token, TokenAccount};

use crate::constants::{MAX_TITLE_LEN, POOL_SEED, USDC_MINT, VAULT_SEED};
use crate::errors::PayPulseError;
use crate::events::PoolCreated;
use crate::state::{Member, Pool, PoolStatus};

#[derive(Accounts)]
#[instruction(pool_id: u64)]
pub struct CreatePool<'info> {
    #[account(mut)]
    pub organizer: Signer<'info>,

    /// Proves the organizer belongs to the group the pool is opened in.
    #[account(
        constraint = membership.proves(organizer.key(), membership.group)
            @ PayPulseError::NotGroupMember
    )]
    pub membership: Account<'info, Member>,

    /// CHECK: Only stored as the settlement destination; it does not sign here.
    pub recipient: UncheckedAccount<'info>,

    #[account(address = USDC_MINT @ PayPulseError::UnsupportedMint)]
    pub usdc_mint: Account<'info, Mint>,

    #[account(
        init,
        payer = organizer,
        space = 8 + Pool::INIT_SPACE,
        seeds = [POOL_SEED, organizer.key().as_ref(), &pool_id.to_le_bytes()],
        bump
    )]
    pub pool: Account<'info, Pool>,

    #[account(
        init,
        payer = organizer,
        token::mint = usdc_mint,
        token::authority = pool,
        seeds = [VAULT_SEED, pool.key().as_ref()],
        bump
    )]
    pub pool_vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

impl CreatePool<'_> {
    pub fn create_pool(
        &mut self,
        pool_id: u64,
        target_amount: u64,
        deadline: i64,
        title: String,
        bumps: &CreatePoolBumps,
    ) -> Result<()> {
        require!(target_amount > 0, PayPulseError::InvalidTargetAmount);
        require!(!title.trim().is_empty(), PayPulseError::EmptyTitle);
        require!(
            title.len() <= MAX_TITLE_LEN as usize,
            PayPulseError::TitleTooLong
        );

        let now = Clock::get()?.unix_timestamp;
        require!(deadline > now, PayPulseError::DeadlineInPast);

        self.pool.set_inner(Pool {
            group: self.membership.group,
            organizer: self.organizer.key(),
            recipient: self.recipient.key(),
            usdc_mint: self.usdc_mint.key(),
            pool_id,
            target_amount,
            total_contributed: 0,
            total_refunded: 0,
            deadline,
            status: PoolStatus::Funding,
            bump: bumps.pool,
            vault_bump: bumps.pool_vault,
            title: title.clone(),
        });

        emit!(PoolCreated {
            pool: self.pool.key(),
            group: self.pool.group,
            organizer: self.pool.organizer,
            recipient: self.pool.recipient,
            usdc_mint: self.pool.usdc_mint,
            pool_id,
            target_amount,
            deadline,
            title,
        });

        Ok(())
    }
}
