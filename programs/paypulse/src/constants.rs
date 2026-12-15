use anchor_lang::prelude::*;

/// The only mint a pool can be opened in: Circle's USDC on the cluster this
/// build targets. Surfpool forks mainnet, so the default also serves localnet.
#[cfg(not(feature = "devnet"))]
pub const USDC_MINT: Pubkey = pubkey!("EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v");
#[cfg(feature = "devnet")]
pub const USDC_MINT: Pubkey = pubkey!("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");

/// Smallest deposit a pool accepts, in base units (1 USDC), unless the deposit
/// is exactly the amount the pool still needs.
#[constant]
pub const MIN_CONTRIBUTION: u64 = 1_000_000;

/// Seed prefix of a [`Group`](crate::state::Group) account.
#[constant]
pub const GROUP_SEED: &[u8] = b"group";

/// Seed prefix of a [`Member`](crate::state::Member) account.
#[constant]
pub const MEMBER_SEED: &[u8] = b"member";

/// Seed prefix of a [`Pool`](crate::state::Pool) account.
#[constant]
pub const POOL_SEED: &[u8] = b"pool";

/// Seed prefix of the token account that holds a pool's USDC.
#[constant]
pub const VAULT_SEED: &[u8] = b"vault";

/// Seed prefix of a [`ContributionRecord`](crate::state::ContributionRecord) account.
#[constant]
pub const CONTRIBUTION_SEED: &[u8] = b"contribution";

/// Longest group name the program stores, in UTF-8 bytes.
#[constant]
pub const MAX_GROUP_NAME_LEN: u32 = 64;

/// Longest pool title the program stores, in UTF-8 bytes.
#[constant]
pub const MAX_TITLE_LEN: u32 = 64;

/// Longest note a contributor can attach to a deposit, in UTF-8 bytes.
#[constant]
pub const MAX_NOTE_LEN: u32 = 80;

/// Seconds after the deadline during which only the recipient can close a
/// fully funded pool (7 days). After that anyone can expire it for refunds.
#[constant]
pub const SETTLEMENT_GRACE_PERIOD: i64 = 7 * 24 * 60 * 60;
