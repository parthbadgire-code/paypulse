//! Moves out of a pool's vault. The pool account owns the vault, so each of
//! them is signed with the pool's seeds.
//!
//! Instructions take the vault as an unchecked account, pinned by its seeds,
//! because it stops existing once the pool owes nothing and it is closed. A typed
//! token account would then fail to load before the instruction could report
//! why it refuses, for example that the pool is already settled.

use anchor_lang::prelude::*;
use anchor_spl::token::{self, accessor, Burn, CloseAccount, Mint, Token, TokenAccount, Transfer};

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

/// Closes the vault and sends its rent to `rent_receiver`. Call it only once
/// the pool owes nothing: after a settlement, after the last refund, or when
/// an empty pool is cancelled.
///
/// Whatever the vault still holds at that point was sent to it outside
/// `contribute` and belongs to nobody the program knows. It is burned, because
/// a token account can only be closed empty, and because paying it to anyone
/// would let a pool hand out money that no contributor deposited.
pub fn close_vault<'info>(
    pool: &Account<'info, Pool>,
    vault: &AccountInfo<'info>,
    mint: &Account<'info, Mint>,
    rent_receiver: &AccountInfo<'info>,
    token_program: &Program<'info, Token>,
) -> Result<()> {
    let pool_id = pool.pool_id.to_le_bytes();
    let signer_seeds: &[&[&[u8]]] =
        &[&[POOL_SEED, pool.organizer.as_ref(), &pool_id, &[pool.bump]]];

    let stray = accessor::amount(vault)?;
    if stray > 0 {
        let accounts = Burn {
            mint: mint.to_account_info(),
            from: vault.clone(),
            authority: pool.to_account_info(),
        };
        token::burn(
            CpiContext::new_with_signer(token_program.to_account_info(), accounts, signer_seeds),
            stray,
        )?;
    }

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
