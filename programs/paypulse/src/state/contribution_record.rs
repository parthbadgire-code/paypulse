use anchor_lang::prelude::*;

/// What one wallet has deposited into one pool.
///
/// PDA: `["contribution", pool, contributor]`
#[account]
#[derive(InitSpace)]
pub struct ContributionRecord {
    pub pool: Pubkey,
    pub contributor: Pubkey,
    /// Sum of this wallet's deposits, in base units.
    pub amount: u64,
    /// Set once the deposit has been paid back after expiry.
    pub refunded: bool,
    pub bump: u8,
}

impl ContributionRecord {
    pub fn is_refundable(&self) -> bool {
        !self.refunded && self.amount > 0
    }
}
