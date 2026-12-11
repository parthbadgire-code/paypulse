//! Moves out of a pool's vault. The pool account owns the vault, so each of
//! them is signed with the pool's seeds.
//!
//! Instructions take the vault as an unchecked account, pinned by its seeds,
//! because it stops existing once it has been emptied and closed. A typed
//! token account would then fail to load before the instruction could report
//! why it refuses, for example that the pool is already settled.

use anchor_lang::prelude::*;
use anchor_spl::token::{self, accessor, CloseAccount, Token, TokenAccount, Transfer};

use crate::constants::POOL_SEED;
use crate::state::Pool;

/// Sends `amount` from the vault to `destination`.
pub fn pay_from_vault<'info>(
    pool: &Account<'info, Pool>,
    vault: &AccountInfo<'info>,
    destination: &Account<'info, TokenAccount>,
    token_program: &Program<'info, Token>,
    amount: u64,
) -> Result<()> {
    let pool_id = pool.pool_id.to_le_bytes();
    let signer_seeds: &[&[&[u8]]] =
        &[&[POOL_SEED, pool.organizer.as_ref(), &pool_id, &[pool.bump]]];

    let accounts = Transfer {
        from: vault.clone(),
        to: destination.to_account_info(),
        authority: pool.to_account_info(),
    };

    token::transfer(
        CpiContext::new_with_signer(token_program.to_account_info(), accounts, signer_seeds),
        amount,
    )
}

/// Closes the vault if it holds nothing and sends its rent to `rent_receiver`.
///
/// Tokens sent to the vault outside `contribute` are not tracked and keep it
/// open. Their sender loses them, and the organizer does not get the vault's
/// rent back.
pub fn close_vault_if_empty<'info>(
    pool: &Account<'info, Pool>,
    vault: &AccountInfo<'info>,
    rent_receiver: &AccountInfo<'info>,
    token_program: &Program<'info, Token>,
) -> Result<()> {
    if accessor::amount(vault)? > 0 {
        return Ok(());
    }

    let pool_id = pool.pool_id.to_le_bytes();
    let signer_seeds: &[&[&[u8]]] =
        &[&[POOL_SEED, pool.organizer.as_ref(), &pool_id, &[pool.bump]]];

    let accounts = CloseAccount {
        account: vault.clone(),
        destination: rent_receiver.clone(),
        authority: pool.to_account_info(),
    };

    token::close_account(CpiContext::new_with_signer(
        token_program.to_account_info(),
        accounts,
        signer_seeds,
    ))
}
