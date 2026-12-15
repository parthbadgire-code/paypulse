use anchor_lang::prelude::*;

use crate::constants::MAX_GROUP_NAME_LEN;

/// People who pay for things together. Every pool is opened inside a group,
/// and only the group's members can pay into it.
///
/// PDA: `["group", creator, group_id.to_le_bytes()]`
#[account]
#[derive(InitSpace)]
pub struct Group {
    /// Wallet that created the group. It can only replace the invite key.
    pub creator: Pubkey,
    /// Identifier chosen by the creator, unique per creator.
    pub group_id: u64,
    /// Public half of the key inside the group's invite link. Whoever can sign
    /// with it can join.
    pub invite_key: Pubkey,
    pub bump: u8,
    /// What the group calls itself. Never empty.
    #[max_len(MAX_GROUP_NAME_LEN)]
    pub name: String,
}
