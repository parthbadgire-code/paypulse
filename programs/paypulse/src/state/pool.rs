use anchor_lang::prelude::*;

use crate::constants::{MAX_TITLE_LEN, SETTLEMENT_GRACE_PERIOD};

/// Lifecycle of a pool. Every state but `Funding` is final, except that an
/// `Expired` pool nobody ever paid into can still be `Cancelled`.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Copy, Debug, PartialEq, Eq)]
pub enum PoolStatus {
    /// Accepting contributions until the target is met or the deadline arrives.
    Funding,
    /// The recipient claimed the full target.
    Settled,
    /// The deadline arrived short of the target, or the recipient left a full
    /// pool uncollected past the grace period; deposits can be reclaimed.
    Expired,
    /// The organizer withdrew the pool before anyone paid in. The account is
    /// kept so that its address can never be reused for different terms.
    Cancelled,
}

/// A group payment pool.
///
/// PDA: `["pool", organizer, pool_id.to_le_bytes()]`
#[account]
#[derive(InitSpace)]
pub struct Pool {
    /// Group the pool was opened in. Only its members can contribute.
    pub group: Pubkey,
    /// Wallet that created the pool. It has no authority over the funds.
    pub organizer: Pubkey,
    /// Only wallet that can settle the pool.
    pub recipient: Pubkey,
    /// Mint every deposit and payout must use.
    pub usdc_mint: Pubkey,
    /// Identifier chosen by the organizer, unique per organizer.
    pub pool_id: u64,
    /// Exact amount, in base units, the pool must reach to settle.
    pub target_amount: u64,
    /// Sum of all deposits, in base units.
    pub total_contributed: u64,
    /// Sum of all refunds paid after expiry, in base units.
    pub total_refunded: u64,
    /// Unix timestamp from which contributions are refused.
    pub deadline: i64,
    pub status: PoolStatus,
    pub bump: u8,
    pub vault_bump: u8,
    /// What the pool is for, as the organizer named it. Never empty.
    #[max_len(MAX_TITLE_LEN)]
    pub title: String,
}

impl Pool {
    /// Amount still missing to reach the target.
    pub fn remaining_amount(&self) -> u64 {
        self.target_amount.saturating_sub(self.total_contributed)
    }

    pub fn is_funding(&self) -> bool {
        self.status == PoolStatus::Funding
    }

    pub fn is_fully_funded(&self) -> bool {
        self.total_contributed == self.target_amount
    }

    pub fn deadline_reached(&self, now: i64) -> bool {
        now >= self.deadline
    }

    /// Whether the recipient's exclusive time to collect a full pool has ended.
    pub fn grace_period_over(&self, now: i64) -> bool {
        now >= self.deadline.saturating_add(SETTLEMENT_GRACE_PERIOD)
    }
}
