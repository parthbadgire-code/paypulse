use anchor_lang::prelude::*;

use crate::errors::PayPulseError;
use crate::events::InviteReset;
use crate::state::Group;

#[derive(Accounts)]
pub struct ResetInvite<'info> {
    pub creator: Signer<'info>,

    #[account(mut, has_one = creator @ PayPulseError::UnauthorizedCreator)]
    pub group: Account<'info, Group>,
}

impl ResetInvite<'_> {
    /// Replaces the invite key, so links shared before stop working. Everyone
    /// who already joined stays a member.
    pub fn reset_invite(&mut self, invite_key: Pubkey) -> Result<()> {
        self.group.invite_key = invite_key;

        emit!(InviteReset {
            group: self.group.key(),
        });

        Ok(())
    }
}
