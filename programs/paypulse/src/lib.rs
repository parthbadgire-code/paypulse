//! PayPulse: conditional group payments.
//!
//! Contributors pool USDC toward a fixed target. If the target is met, the
//! designated recipient claims all of it; if the deadline arrives first, each
//! contributor reclaims their own deposit. The organizer never has custody.

use anchor_lang::prelude::*;

pub mod constants;
pub mod errors;
pub mod events;
pub mod instructions;
pub mod state;

use instructions::*;

declare_id!("ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n");

#[program]
pub mod paypulse {
    use super::*;

    /// IX-01: open a titled pool with a target, a deadline and a recipient.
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

    /// IX-05: return a contributor's deposit from an expired pool.
    pub fn claim_refund(ctx: Context<ClaimRefund>) -> Result<()> {
        ctx.accounts.claim_refund()
    }
}
