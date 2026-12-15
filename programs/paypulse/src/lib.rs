//! PayPulse: conditional group payments.
//!
//! Members of a group pool USDC toward a fixed target. If the target is met, the
//! designated recipient claims all of it; if the deadline arrives first, each
//! contributor gets their own deposit back. The organizer never has custody.

use anchor_lang::prelude::*;

pub mod constants;
pub mod custody;
pub mod errors;
pub mod events;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n");

#[program]
pub mod paypulse {
    use super::*;

    /// IX-01: open a titled pool in a group, with a target, a deadline and a recipient.
    pub fn create_pool(
        ctx: Context<CreatePool>,
        pool_id: u64,
        target_amount: u64,
        deadline: i64,
        title: String,
    ) -> Result<()> {
        ctx.accounts
            .create_pool(pool_id, target_amount, deadline, title, &ctx.bumps)
    }

    /// IX-02: deposit USDC into a pool that is still funding, with an
    /// optional note that is published in the event.
    pub fn contribute(ctx: Context<Contribute>, amount: u64, note: String) -> Result<()> {
        ctx.accounts.contribute(amount, note, &ctx.bumps)
    }

    /// IX-03: pay a fully funded pool out to its recipient.
    pub fn settle_pool(ctx: Context<SettlePool>) -> Result<()> {
        ctx.accounts.settle_pool()
    }

    /// IX-04: mark a pool expired once its deadline has arrived, if it is
    /// underfunded or was left uncollected past the grace period.
    pub fn expire_pool(ctx: Context<ExpirePool>) -> Result<()> {
        ctx.accounts.expire_pool()
    }

    /// IX-05: return a contributor's deposit from an expired pool. Anyone can
    /// send it; the money only ever goes to the contributor.
    pub fn claim_refund(ctx: Context<ClaimRefund>) -> Result<()> {
        ctx.accounts.claim_refund()
    }

    /// IX-06: let the organizer withdraw a pool nobody has paid into.
    pub fn cancel_pool(ctx: Context<CancelPool>) -> Result<()> {
        ctx.accounts.cancel_pool()
    }

    /// IX-07: let a contributor reclaim their record's rent after the pool
    /// has paid out.
    pub fn close_record(ctx: Context<CloseRecord>) -> Result<()> {
        ctx.accounts.close_record()
    }

    /// IX-08: open a named group with the signer as its first member.
    pub fn create_group(
        ctx: Context<CreateGroup>,
        group_id: u64,
        name: String,
        invite_key: Pubkey,
    ) -> Result<()> {
        ctx.accounts
            .create_group(group_id, name, invite_key, &ctx.bumps)
    }

    /// IX-09: join a group with the key from its invite link.
    pub fn join_group(ctx: Context<JoinGroup>) -> Result<()> {
        ctx.accounts.join_group(&ctx.bumps)
    }

    /// IX-10: let the creator replace a group's invite key.
    pub fn reset_invite(ctx: Context<ResetInvite>, invite_key: Pubkey) -> Result<()> {
        ctx.accounts.reset_invite(invite_key)
    }
}
