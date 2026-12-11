use anchor_lang::prelude::*;

/// What one wallet has deposited into one pool. Closed when the deposit is
/// refunded, or by its contributor once the pool has paid out, so an existing
/// record always holds a positive amount.
///
/// PDA: `["contribution", pool, contributor]`
#[account]
#[derive(InitSpace)]
pub struct ContributionRecord {
    pub pool: Pubkey,
    pub contributor: Pubkey,
    /// Sum of this wallet's deposits, in base units.
    pub amount: u64,
    pub bump: u8,
}
