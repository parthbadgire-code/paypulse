use anchor_lang::prelude::*;

use crate::constants::{GROUP_SEED, MAX_GROUP_NAME_LEN, MEMBER_SEED};
use crate::errors::PayPulseError;
use crate::events::{GroupCreated, MemberJoined};
use crate::state::{Group, Member};

#[derive(Accounts)]
#[instruction(group_id: u64)]
pub struct CreateGroup<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        init,
        payer = creator,
        space = 8 + Group::INIT_SPACE,
        seeds = [GROUP_SEED, creator.key().as_ref(), &group_id.to_le_bytes()],
        bump
    )]
    pub group: Account<'info, Group>,

    #[account(
        init,
        payer = creator,
        space = 8 + Member::INIT_SPACE,
        seeds = [MEMBER_SEED, group.key().as_ref(), creator.key().as_ref()],
        bump
    )]
    pub membership: Account<'info, Member>,

    pub system_program: Program<'info, System>,
}

impl CreateGroup<'_> {
    /// Opens a group with its creator as the first member.
    pub fn create_group(
        &mut self,
        group_id: u64,
        name: String,
        invite_key: Pubkey,
        bumps: &CreateGroupBumps,
    ) -> Result<()> {
        require!(!name.trim().is_empty(), PayPulseError::EmptyGroupName);
        require!(
            name.len() <= MAX_GROUP_NAME_LEN as usize,
            PayPulseError::GroupNameTooLong
        );

        let group = self.group.key();
        let creator = self.creator.key();

        self.group.set_inner(Group {
            creator,
            group_id,
            invite_key,
            bump: bumps.group,
            name: name.clone(),
        });
        self.membership.set_inner(Member {
            group,
            wallet: creator,
            bump: bumps.membership,
        });

        emit!(GroupCreated {
            group,
            creator,
            group_id,
            name,
        });
        emit!(MemberJoined {
            group,
            wallet: creator,
        });

        Ok(())
    }
}
