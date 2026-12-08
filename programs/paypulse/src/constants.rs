use anchor_lang::prelude::*;

/// Seed prefix of a [`Pool`](crate::state::Pool) account.
#[constant]
pub const POOL_SEED: &[u8] = b"pool";

/// Seed prefix of the token account that holds a pool's USDC.
#[constant]
pub const VAULT_SEED: &[u8] = b"vault";

/// Seed prefix of a [`ContributionRecord`](crate::state::ContributionRecord) account.
#[constant]
pub const CONTRIBUTION_SEED: &[u8] = b"contribution";
