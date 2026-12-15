use anchor_lang::prelude::*;

use crate::constants::MEMBER_SEED;
use crate::errors::PayPulseError;
use crate::events::MemberJoined;
use crate::state::{Group, Member};

#[derive(Accounts)]
pub struct JoinGroup<'info> {
    #[account(mut)]
    pub wallet: Signer<'info>,

    /// The key inside the invite link. Its signature covers this transaction
    /// only, so watching someone join does not let anyone else in.
    #[account(address = group.invite_key @ PayPulseError::InvalidInvite)]
    pub invite: Signer<'info>,

    pub group: Account<'info, Group>,

    #[account(
        init,
        payer = wallet,
        space = 8 + Member::INIT_SPACE,
        seeds = [MEMBER_SEED, group.key().as_ref(), wallet.key().as_ref()],
        bump
    )]
    pub membership: Account<'info, Member>,

    pub system_program: Program<'info, System>,
}

impl JoinGroup<'_> {
    pub fn join_group(&mut self, bumps: &JoinGroupBumps) -> Result<()> {
        let group = self.group.key();
        let wallet = self.wallet.key();

        self.membership.set_inner(Member {
            group,
            wallet,
            bump: bumps.membership,
        });

        emit!(MemberJoined { group, wallet });

        Ok(())
    }
}
