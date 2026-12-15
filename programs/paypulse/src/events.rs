use anchor_lang::prelude::*;

#[event]
pub struct GroupCreated {
    pub group: Pubkey,
    pub creator: Pubkey,
    pub group_id: u64,
    pub name: String,
}

#[event]
pub struct MemberJoined {
    pub group: Pubkey,
    pub wallet: Pubkey,
}

#[event]
pub struct InviteReset {
    pub group: Pubkey,
}

#[event]
pub struct PoolCreated {
    pub pool: Pubkey,
    pub group: Pubkey,
    pub organizer: Pubkey,
    pub recipient: Pubkey,
    pub usdc_mint: Pubkey,
    pub pool_id: u64,
    pub target_amount: u64,
    pub deadline: i64,
    pub title: String,
}

#[event]
pub struct ContributionMade {
    pub pool: Pubkey,
    pub contributor: Pubkey,
    pub amount: u64,
    /// What the contributor wrote with this deposit. May be empty.
    pub note: String,
    /// The contributor's recorded deposit after this contribution.
    pub contributor_total: u64,
    /// The pool's recorded deposits after this contribution.
    pub pool_total: u64,
}

#[event]
pub struct PoolSettled {
    pub pool: Pubkey,
    pub recipient: Pubkey,
    pub amount: u64,
}

#[event]
pub struct PoolExpired {
    pub pool: Pubkey,
    pub total_contributed: u64,
}

#[event]
pub struct PoolCancelled {
    pub pool: Pubkey,
    pub organizer: Pubkey,
}

#[event]
pub struct RefundClaimed {
    pub pool: Pubkey,
    pub contributor: Pubkey,
    pub amount: u64,
}
