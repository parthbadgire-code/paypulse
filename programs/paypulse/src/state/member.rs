use anchor_lang::prelude::*;

/// Proof that a wallet belongs to a group.
///
/// PDA: `["member", group, wallet]`
#[account]
#[derive(InitSpace)]
pub struct Member {
    pub group: Pubkey,
    pub wallet: Pubkey,
    pub bump: u8,
}

impl Member {
    /// Whether this is the membership of `wallet` in `group`.
    pub fn proves(&self, wallet: Pubkey, group: Pubkey) -> bool {
        self.wallet == wallet && self.group == group
    }
}
