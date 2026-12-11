# PayPulse — Conditional Group Payment Protocol on Solana

[![Solana](https://img.shields.io/badge/Solana-Anchor-purple.svg)](https://solana.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Framework](https://img.shields.io/badge/Framework-Next.js%2015-black.svg)](https://nextjs.org)

PayPulse lets a group pool USDC toward a shared payment without trusting an
organizer with the money. A pool has a fixed target, a deadline and a
predetermined recipient. If the target is reached, the recipient claims all of
it. If the deadline arrives first, every contributor takes their own deposit
back.

| | |
|---|---|
| **Category** | Payments |
| **Stack** | Rust, Anchor 0.32, SPL Token, Next.js |
| **Team** | Parth Badgire & Sidharth Punna |
| **Program ID** | `ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n` |
| **Status** | Tested locally on Surfpool. Not yet deployed to devnet. |

## Contents

1. [Overview](#1-overview)
2. [Actors and use cases](#2-actors-and-use-cases)
3. [Architecture](#3-architecture)
4. [Program specification](#4-program-specification)
5. [Requirements and tests](#5-requirements-and-tests)
6. [Security model](#6-security-model)
7. [Scope](#7-scope)
8. [Repository structure](#8-repository-structure)
9. [Getting started](#9-getting-started)

---

## 1. Overview

When a group collects money for a shared payment, someone usually holds it. If
the goal is not reached, or the organizer disappears, contributors depend on
that person to give it back.

PayPulse removes the holder:

- **No organizer custody.** Deposits sit in a token account that only the
  program can move. The organizer who creates a pool has no authority over it.
- **All or nothing.** The recipient is paid only when contributions equal the
  target exactly, and is then paid the whole amount in one transaction.
- **Refunds without permission.** Once the deadline arrives short of the
  target, anyone can mark the pool expired and anyone can send the refunds.
  Each one can only go back to the wallet that paid it in.
- **No stuck money.** A full pool that its recipient has not collected 7 days
  after the deadline can be expired and refunded like any other.
- **USDC only.** The program refuses to open a pool in any other token.

---

## 2. Actors and use cases

Every actor is an ordinary Solana wallet that signs its own transactions.
Nothing happens automatically: each state change is an explicit transaction.

| Actor | Role |
|---|---|
| **Organizer** | Creates a pool and sets its title, target, deadline and recipient. Can cancel it while nobody has paid in. |
| **Contributor** | Deposits USDC before the deadline, with an optional note; gets it back if the pool expires. |
| **Recipient** | Claims the pooled USDC once the target is reached. |
| **Any signer** | Marks a pool expired when the rules allow it, and sends refunds to contributors. |

| ID | Use case | Actor | On-chain effect |
|---|---|---|---|
| UC-01 | Create a payment pool | Organizer | A new pool in the funding state with a zero balance. |
| UC-03 | Contribute USDC | Contributor | USDC moves into pool custody; the pool total and the contributor's record grow. |
| UC-04 | Settle a successful pool | Recipient | All pooled USDC moves to the recipient; the pool becomes settled. |
| UC-05 | Expire an unsuccessful pool | Any signer | The pool becomes expired. |
| UC-06 | Refund a contribution | Any signer | The contributor's recorded deposit moves back to them; the record is closed. |
| UC-08 | Cancel an unused pool | Organizer | The pool is marked cancelled for good and its vault is closed. |
| UC-09 | Reclaim a record's rent | Contributor | The contributor's record in a paid-out pool is closed and its rent returns to them. |

UC-02 (view a pool) and UC-07 (view contribution history) change no on-chain
state. They are served off chain from account reads and the program's events.

---

## 3. Architecture

### 3.1 System overview

Wallets sign transactions built by the web app. The program owns the pool
state and is the only authority over the vault. It moves USDC by calling the
SPL Token program.

```mermaid
flowchart LR
    W([Organizer, contributor<br/>and recipient wallets])
    APP[Next.js app]

    subgraph SOL[Solana]
        PROG[PayPulse program]
        POOL[(Pool)]
        REC[(ContributionRecord)]
        VAULT[(Pool vault)]
        TOKEN[SPL Token program]
    end

    W -->|sign| APP
    APP -->|transactions| PROG
    APP -.->|reads accounts and events| SOL
    PROG -->|owns| POOL
    PROG -->|owns| REC
    POOL -->|token authority of| VAULT
    PROG -->|CPI transfer| TOKEN
    TOKEN -->|moves USDC| VAULT
```

### 3.2 Where USDC can move

USDC moves along exactly three paths, each guarded by the pool's state. No
instruction pays the organizer. The only other thing that can happen to a
token in a vault is that it is burned: anything sent to a vault outside
`contribute` is destroyed when the vault closes (see IX-03).

```mermaid
flowchart LR
    C[Contributor<br/>USDC account]
    V[(Pool vault)]
    R[Recipient<br/>USDC account]

    C -->|contribute<br/>while funding, before the deadline| V
    V -->|settle_pool<br/>only when total equals target| R
    V -->|claim_refund<br/>only when the pool is expired,<br/>only to the wallet that paid in| C
```

### 3.3 Accounts and PDAs

```mermaid
erDiagram
    POOL ||--|| POOL_VAULT : "is token authority of"
    POOL ||--o{ CONTRIBUTION_RECORD : "has one per contributor"

    POOL {
        Pubkey organizer
        Pubkey recipient
        Pubkey usdc_mint
        u64 pool_id
        u64 target_amount
        u64 total_contributed
        u64 total_refunded
        i64 deadline
        PoolStatus status
        u8 bump
        u8 vault_bump
        String title
    }
    POOL_VAULT {
        Pubkey mint
        Pubkey owner
        u64 amount
    }
    CONTRIBUTION_RECORD {
        Pubkey pool
        Pubkey contributor
        u64 amount
        u8 bump
    }
```

| Account | Seeds | Created by | Purpose |
|---|---|---|---|
| `Pool` | `["pool", organizer, pool_id (u64 LE)]` | `create_pool` | Configuration, totals and status of one pool. |
| Pool vault | `["vault", pool]` | `create_pool` | SPL token account holding the pool's USDC. Its authority is the `Pool` PDA. Closed at payout, with the last refund, or on cancellation. |
| `ContributionRecord` | `["contribution", pool, contributor]` | `contribute` (first deposit) | What one wallet has deposited into one pool. Closed when that deposit is refunded, or by its contributor after a payout. |

Accounts cost rent, and where an account is closed its rent goes back to
whoever paid it: a record's to its contributor when it is refunded, a vault's
to the organizer when the pool owes nothing more or is cancelled. The `Pool`
account is never closed. It is the record of what happened, and keeping it
means its address can never be reused for a pool with other terms.

### 3.4 Pool lifecycle

A pool is never in two states and never returns to `Funding`. `Settled` and
`Cancelled` are final. So is `Expired`, with one exception: a pool that never
received a contribution can be cancelled by its organizer, also after it
expired empty.

```mermaid
stateDiagram-v2
    [*] --> Funding : create_pool
    Funding --> Funding : contribute
    Funding --> Settled : settle_pool (total equals target)
    Funding --> Expired : expire_pool (deadline reached, total below target)
    Funding --> Expired : expire_pool (full, 7 days past the deadline)
    Expired --> Expired : claim_refund
    Settled --> Settled : close_record
    Funding --> Cancelled : cancel_pool (nothing contributed)
    Expired --> Cancelled : cancel_pool (nothing contributed)
    Settled --> [*]
    Expired --> [*]
    Cancelled --> [*]
```

### 3.5 Flows

**Target reached**

```mermaid
sequenceDiagram
    actor O as Organizer
    actor C as Contributors
    actor R as Recipient
    participant P as PayPulse program
    participant V as Pool vault

    O->>P: create_pool(pool_id, target, deadline, title)
    P->>V: create empty vault
    loop until total equals target
        C->>P: contribute(amount, note)
        P->>V: transfer amount from contributor
    end
    R->>P: settle_pool()
    V->>R: transfer the full target
    Note over P,V: Pool is Settled, vault is closed
```

**Deadline reached first**

```mermaid
sequenceDiagram
    actor C as Contributors
    actor A as Any signer
    participant P as PayPulse program
    participant V as Pool vault

    C->>P: contribute(amount, note)
    P->>V: transfer amount from contributor
    Note over P,V: Deadline arrives with total below target
    A->>P: expire_pool()
    Note over P: Pool is Expired
    loop each contribution record, once
        A->>P: claim_refund()
        V->>C: transfer their recorded deposit
    end
    Note over V: Vault is closed after the last refund
```

The same flow applies to a pool that reached its target but was never
collected: for 7 days after the deadline only the recipient can act, by
settling. After that anyone can call `expire_pool`, and the refunds follow.

---

## 4. Program specification

All amounts are in USDC base units (6 decimals). All times are Unix seconds
read from the cluster clock.

### 4.1 Instructions

| ID | Instruction | Signer | Purpose |
|---|---|---|---|
| IX-01 | `create_pool(pool_id, target_amount, deadline, title)` | Organizer | Open a titled pool and its vault. |
| IX-02 | `contribute(amount, note)` | Contributor | Deposit USDC into a funding pool, with an optional note. |
| IX-03 | `settle_pool()` | Recipient | Pay a fully funded pool to its recipient. |
| IX-04 | `expire_pool()` | Any signer | Mark a pool expired once its deadline allows it. |
| IX-05 | `claim_refund()` | Any signer | Return a contributor's deposit from an expired pool. |
| IX-06 | `cancel_pool()` | Organizer | Withdraw a pool nobody has paid into. |
| IX-07 | `close_record()` | Contributor | Reclaim the rent of a record in a paid-out pool. |

Checks are listed in the order the program runs them, so the first one that
fails decides the error. Checks on the accounts themselves, marked (Anchor),
run before the program's own.

Every instruction that names the vault takes it as an unchecked account pinned
by its seeds. The vault stops existing when its pool is paid out, fully
refunded or cancelled, and a typed token account would then fail to load
before the instruction could say why it refuses.

#### IX-01 `create_pool(pool_id: u64, target_amount: u64, deadline: i64, title: String)`

| Account | Type | Notes |
|---|---|---|
| `organizer` | signer, writable | Pays rent for the pool and the vault. |
| `recipient` | read-only | Any wallet. Stored as the settlement destination; does not sign. |
| `usdc_mint` | SPL mint | Must be the USDC mint the program was built for. Stored on the pool. |
| `pool` | PDA, created | `["pool", organizer, pool_id]` |
| `pool_vault` | PDA, created | `["vault", pool]`, token account for `usdc_mint` owned by `pool`. |
| `token_program`, `system_program` | programs | |

| Check | Error |
|---|---|
| `usdc_mint` is USDC | `UnsupportedMint` |
| `target_amount > 0` | `InvalidTargetAmount` |
| `title` has a character that is not whitespace | `EmptyTitle` |
| `title` is at most 64 bytes of UTF-8 | `TitleTooLong` |
| `deadline > now` | `DeadlineInPast` |

Effect: the pool is recorded as `Funding` with nothing contributed, under the given title. Emits `PoolCreated`.

#### IX-02 `contribute(amount: u64, note: String)`

| Account | Type | Notes |
|---|---|---|
| `contributor` | signer, writable | Pays rent for the record on their first deposit. |
| `pool` | PDA, writable | |
| `pool_vault` | PDA, writable | |
| `contributor_usdc` | token account, writable | Must hold `pool.usdc_mint` and belong to `contributor`. |
| `contribution_record` | PDA, created if missing | `["contribution", pool, contributor]` |
| `token_program`, `system_program` | programs | |

| Check | Error |
|---|---|
| `amount > 0` | `ZeroContributionAmount` |
| `note` is at most 80 bytes of UTF-8 | `NoteTooLong` |
| Pool is `Funding` | `PoolNotFunding` |
| `now < deadline` | `PoolDeadlinePassed` |
| `amount <= target_amount - total_contributed` | `ContributionExceedsTarget` |
| `amount >= 1 USDC`, or `amount` is exactly the amount still needed | `ContributionBelowMinimum` |

Effect: `amount` moves from `contributor_usdc` to the vault, and is added to
`pool.total_contributed` and to the contributor's record. Emits
`ContributionMade`, which carries the note. The note may be empty and is not
stored in any account.

#### IX-03 `settle_pool()`

| Account | Type | Notes |
|---|---|---|
| `recipient` | signer | Must be `pool.recipient`. |
| `organizer` | writable | Must be `pool.organizer`. Receives the vault's rent. |
| `pool` | PDA, writable | |
| `pool_vault` | PDA, writable | |
| `usdc_mint` | SPL mint, writable | Must be `pool.usdc_mint`. Writable for the burn described below. |
| `recipient_usdc` | token account, writable | Must hold `pool.usdc_mint` and belong to `recipient`. |
| `token_program` | program | |

| Check | Error |
|---|---|
| `organizer` is `pool.organizer` | `ConstraintAddress` (Anchor) |
| Signer is `pool.recipient` | `UnauthorizedRecipient` |
| `usdc_mint` is `pool.usdc_mint` and writable | `ConstraintAddress`, `ConstraintMut` (Anchor) |
| `recipient_usdc` belongs to `recipient` and holds USDC | `ConstraintTokenOwner`, `ConstraintTokenMint` (Anchor) |
| Pool is `Funding` | `PoolNotFunding` |
| `total_contributed == target_amount` | `TargetNotReached` |

Effect: the whole `total_contributed` moves from the vault to `recipient_usdc`,
the vault is closed and the pool becomes `Settled`. Emits `PoolSettled`. There
is no deadline check: a fully funded pool can be settled at any time, as long
as nobody has expired it.

**Closing a vault.** A vault is closed when its pool is done with it: here,
with the last refund (IX-05) and on cancellation (IX-06). A pool that expired
without a contribution keeps its vault until its organizer cancels it.
Anything a vault still holds when it closes was sent to it outside
`contribute`. The program burns it, which cannot be undone, then closes the
vault and returns its rent to the organizer, along with any SOL that was sent
to the vault. The tokens are not paid to anyone, because a pool must never
hand out money that no contributor deposited, least of all to the organizer.

#### IX-04 `expire_pool()`

| Account | Type | Notes |
|---|---|---|
| `caller` | signer | Any wallet. |
| `pool` | PDA, writable | |

| Check | Error |
|---|---|
| Pool is `Funding` | `PoolNotFunding` |
| `now >= deadline` | `DeadlineNotReached` |
| `total_contributed < target_amount`, or `now >= deadline + 7 days` | `GracePeriodNotOver` |

Effect: the pool becomes `Expired`. No tokens move. Emits `PoolExpired`.

#### IX-05 `claim_refund()`

| Account | Type | Notes |
|---|---|---|
| `caller` | signer | Any wallet. |
| `contributor` | writable | The wallet stored on the record. Does not sign. Receives the record's rent. |
| `organizer` | writable | Must be `pool.organizer`. Receives the vault's rent after the last refund. |
| `pool` | PDA, writable | |
| `pool_vault` | PDA, writable | |
| `usdc_mint` | SPL mint, writable | Must be `pool.usdc_mint`. |
| `contribution_record` | PDA, closed | `["contribution", pool, record.contributor]` |
| `contributor_usdc` | token account, writable | Holds `pool.usdc_mint` and belongs to `contributor`. Their associated account, unless `caller` is the contributor. |
| `token_program` | program | |

| Check | Error |
|---|---|
| The record and the token account exist | `AccountNotInitialized` (Anchor) |
| `organizer` is `pool.organizer` | `ConstraintAddress` (Anchor) |
| `usdc_mint` is `pool.usdc_mint` and writable | `ConstraintAddress`, `ConstraintMut` (Anchor) |
| The record belongs to this pool | `ConstraintSeeds` (Anchor) |
| `contributor` is `contribution_record.contributor` | `ContributorMismatch` |
| `contributor_usdc` is the contributor's associated account, or `caller` is the contributor | `RefundAccountNotAssociated` |
| `contributor_usdc` belongs to `contributor` and holds USDC | `ConstraintTokenOwner`, `ConstraintTokenMint` (Anchor) |
| Pool is `Expired` | `PoolNotExpired` |

Effect: the record's full `amount` moves from the vault to `contributor_usdc`,
`pool.total_refunded` grows by that amount, and the record is closed. Closing
it is what makes a second refund impossible. If every deposit has now been
refunded, the vault is closed too. Emits `RefundClaimed`.

The sender cannot send the money to anyone but the contributor: the token
account must belong to the wallet stored on the record when the deposit was
made. Someone sending a refund for a contributor has no say in which of that
wallet's accounts is paid either: it must be the associated token account,
the one every wallet shows. Only the contributor, sending their own refund,
may name another account they own, so a contributor whose usual account is
frozen or was handed away can still get their deposit back. The program does
not create token accounts. A sender who finds the contributor has none
creates the associated one in the same transaction, which is what the app
does.

#### IX-06 `cancel_pool()`

| Account | Type | Notes |
|---|---|---|
| `organizer` | signer, writable | Must be `pool.organizer`. Receives the vault's rent. |
| `pool` | PDA, writable | |
| `pool_vault` | PDA, writable | |
| `usdc_mint` | SPL mint, writable | Must be `pool.usdc_mint`. |
| `token_program` | program | |

| Check | Error |
|---|---|
| Signer is `pool.organizer` | `UnauthorizedOrganizer` |
| `usdc_mint` is `pool.usdc_mint` and writable | `ConstraintAddress`, `ConstraintMut` (Anchor) |
| Pool is not already `Cancelled` | `PoolAlreadyCancelled` |
| `total_contributed == 0` | `PoolHasContributions` |

Effect: the pool becomes `Cancelled` and its vault is closed. No USDC is paid
to anyone, because none was ever deposited; anything sent to the vault
directly is burned. The pool may be `Funding` or `Expired`. Emits
`PoolCancelled`.

The pool account stays. Its address comes from the organizer and the pool id
alone, so if cancelling closed it, the organizer could open a pool with a
different recipient, target or deadline at an address the group had already
checked. Kept, the address is spent: creating a pool with the same id fails.

#### IX-07 `close_record()`

| Account | Type | Notes |
|---|---|---|
| `contributor` | signer, writable | Must be `contribution_record.contributor`. Receives the record's rent. |
| `pool` | PDA | |
| `contribution_record` | PDA, closed | `["contribution", pool, record.contributor]` |

| Check | Error |
|---|---|
| The record exists | `AccountNotInitialized` (Anchor) |
| Signer is `contribution_record.contributor` | `ContributorMismatch` |
| Pool is `Settled` | `PoolNotSettled` |

Effect: the record is closed and its rent returns to the contributor. No USDC
moves and the pool does not change.

Only the contributor can do this, unlike a refund. The record is their
on-chain proof of having paid into the pool, and the only cost of keeping it
is theirs. In an expired pool the record is what a refund pays out, so it
closes with the refund and not before.

### 4.2 Account data

**`Pool`** (215 bytes including the 8-byte discriminator)

| Field | Type | Meaning |
|---|---|---|
| `organizer` | `Pubkey` | Wallet that created the pool. Has no authority over the funds. |
| `recipient` | `Pubkey` | The only wallet that can settle the pool. |
| `usdc_mint` | `Pubkey` | Mint every deposit and payout must use. |
| `pool_id` | `u64` | Identifier chosen by the organizer, unique per organizer. |
| `target_amount` | `u64` | Exact amount the pool must reach to settle. |
| `total_contributed` | `u64` | Sum of all deposits. |
| `total_refunded` | `u64` | Sum of all refunds paid after expiry. |
| `deadline` | `i64` | Time from which contributions are refused. |
| `status` | `PoolStatus` | `Funding`, `Settled`, `Expired` or `Cancelled`. |
| `bump` | `u8` | Bump of the pool PDA. |
| `vault_bump` | `u8` | Bump of the vault PDA. |
| `title` | `String` (up to 64 bytes) | What the pool is for, as the organizer named it. Never empty, fixed at creation. |

**`ContributionRecord`** (81 bytes including the 8-byte discriminator)

| Field | Type | Meaning |
|---|---|---|
| `pool` | `Pubkey` | Pool this record belongs to. |
| `contributor` | `Pubkey` | Wallet that made the deposits. |
| `amount` | `u64` | Sum of this wallet's deposits into the pool. Always above zero. |
| `bump` | `u8` | Bump of the record PDA. |

**Constants**

| Name | Value | Meaning |
|---|---|---|
| `USDC_MINT` | `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, or `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` with the `devnet` feature | The only mint a pool can use. |
| `MIN_CONTRIBUTION` | `1_000_000` (1 USDC) | Smallest deposit, unless it completes the pool. |
| `MAX_TITLE_LEN` | 64 bytes | Longest pool title. |
| `MAX_NOTE_LEN` | 80 bytes | Longest deposit note. |
| `SETTLEMENT_GRACE_PERIOD` | 604,800 seconds (7 days) | Time after the deadline in which only the recipient can close a full pool. |

### 4.3 Errors

| Code | Name | Returned when |
|---|---|---|
| 6000 | `InvalidTargetAmount` | A pool is created with a target of zero. |
| 6001 | `DeadlineInPast` | A pool is created with a deadline that is not in the future. |
| 6002 | `ZeroContributionAmount` | A deposit of zero is attempted. |
| 6003 | `PoolNotFunding` | A deposit, settlement or expiration targets a settled, expired or cancelled pool. |
| 6004 | `PoolDeadlinePassed` | A deposit arrives at or after the deadline. |
| 6005 | `ContributionExceedsTarget` | A deposit is larger than the amount still needed. |
| 6006 | `UnauthorizedRecipient` | A wallet other than the recipient tries to settle. |
| 6007 | `TargetNotReached` | Settlement is attempted below the target. |
| 6008 | `DeadlineNotReached` | Expiration is attempted before the deadline. |
| 6009 | `GracePeriodNotOver` | Expiration is attempted on a fully funded pool less than 7 days after its deadline. |
| 6010 | `ContributorMismatch` | A refund names a wallet other than the one that made the deposit, or a wallet tries to close a record that is not its own. |
| 6011 | `PoolNotExpired` | A refund is sent from a pool that is not expired. |
| 6012 | `MathOverflow` | A running total would overflow. |
| 6013 | `EmptyTitle` | A pool is created with an empty or whitespace-only title. |
| 6014 | `TitleTooLong` | A pool is created with a title longer than 64 bytes. |
| 6015 | `UnsupportedMint` | A pool is created in a token other than USDC. |
| 6016 | `ContributionBelowMinimum` | A deposit is under 1 USDC and is not exactly the amount still needed. |
| 6017 | `NoteTooLong` | A deposit carries a note longer than 80 bytes. |
| 6018 | `UnauthorizedOrganizer` | A wallet other than the organizer tries to cancel. |
| 6019 | `PoolHasContributions` | Cancellation is attempted on a pool that has received a deposit. |
| 6020 | `PoolAlreadyCancelled` | Cancellation is attempted on a cancelled pool. |
| 6021 | `PoolNotSettled` | A contributor tries to close their record in a pool that has not paid out: one still funding, or one that expired and will refund them instead. |
| 6022 | `RefundAccountNotAssociated` | Someone other than the contributor sends a refund to an account that is not the contributor's associated USDC account. |

Some refusals come from Anchor or another program rather than from this list:

- A refund for a record that does not exist, because nothing was deposited or
  it was already refunded, fails with `AccountNotInitialized` (3012). If
  someone has since sent SOL to the closed record's address it fails with
  `AccountOwnedByWrongProgram` (3007) instead.
- A substituted account fails the constraint that pins it: `ConstraintSeeds`
  (2006) for a pool, vault or record, `ConstraintAddress` (2012) for the
  organizer or the USDC mint, `ConstraintTokenMint` (2014) or
  `ConstraintTokenOwner` (2015) for a token account.
- The USDC mint passed read-only to `settle_pool`, `claim_refund` or
  `cancel_pool` fails with `ConstraintMut` (2000).
- A Token-2022 mint passed to `create_pool` fails with
  `AccountOwnedByWrongProgram` before `UnsupportedMint` is reached.
- Creating a pool with an id the organizer has already used fails in the
  System Program, because the address is taken.

### 4.4 Events

| Event | Emitted by | Fields |
|---|---|---|
| `PoolCreated` | `create_pool` | `pool`, `organizer`, `recipient`, `usdc_mint`, `pool_id`, `target_amount`, `deadline`, `title` |
| `ContributionMade` | `contribute` | `pool`, `contributor`, `amount`, `note`, `contributor_total`, `pool_total` |
| `PoolSettled` | `settle_pool` | `pool`, `recipient`, `amount` |
| `PoolExpired` | `expire_pool` | `pool`, `total_contributed` |
| `RefundClaimed` | `claim_refund` | `pool`, `contributor`, `amount` |
| `PoolCancelled` | `cancel_pool` | `pool`, `organizer` |

`close_record` emits no event, and no event reports an amount burned from a
vault. Both show in the transaction itself.

### 4.5 External programs

| Program | Used by | For |
|---|---|---|
| SPL Token (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) | IX-01 | Initializing the vault token account. |
| | IX-02 | Transfer into the vault, signed by the contributor. |
| | IX-03, IX-05 | Transfer out of the vault, signed by the pool PDA. |
| | IX-03, IX-05, IX-06 | Burning stray tokens and closing the vault, signed by the pool PDA. |
| System Program | IX-01, IX-02 | Creating the pool, the vault and contribution records. |

---

## 5. Requirements and tests

Each requirement describes observable behaviour only. Every one is implemented
by at least one instruction and covered by at least one test, and each test is
named after the requirement it checks.

| ID | Kind | Requirement | Instruction | Test file |
|---|---|---|---|---|
| REQ-01 | Behaviour | A pool created with a valid target, future deadline and recipient starts in the funding state with nothing contributed. | IX-01 | `create_pool.test.ts` |
| REQ-02 | Refusal | A pool with a target of zero is refused. | IX-01 | `create_pool.test.ts` |
| REQ-03 | Refusal | A pool whose deadline is at or before the current time is refused. | IX-01 | `create_pool.test.ts` |
| REQ-04 | Behaviour | A deposit into a funding pool before its deadline moves that amount from the contributor into pool custody. | IX-02 | `contribute.test.ts` |
| REQ-05 | Behaviour | A deposit increases the pool's total by the deposit amount. | IX-02 | `contribute.test.ts` |
| REQ-06 | Behaviour | A deposit increases that contributor's recorded contribution by the deposit amount. | IX-02 | `contribute.test.ts` |
| REQ-07 | Refusal | A deposit of zero is refused. | IX-02 | `contribute.test.ts` |
| REQ-08 | Refusal | A deposit into a pool that is not funding is refused. | IX-02 | `contribute.test.ts` |
| REQ-09 | Refusal | A deposit at or after the deadline is refused. | IX-02 | `contribute.test.ts` |
| REQ-10 | Refusal | A deposit larger than the amount still needed is refused. | IX-02 | `contribute.test.ts` |
| REQ-11 | Access | Only the designated recipient can settle a pool. | IX-03 | `settle_pool.test.ts` |
| REQ-12 | Behaviour | Settling a fully funded pool moves all pooled USDC to the recipient. | IX-03 | `settle_pool.test.ts` |
| REQ-13 | Behaviour | Settling a fully funded pool moves it to the settled state. | IX-03 | `settle_pool.test.ts` |
| REQ-14 | Refusal | Settling a pool below its target is refused. | IX-03 | `settle_pool.test.ts` |
| REQ-15 | Refusal | Settling a pool that is not funding is refused. | IX-03 | `settle_pool.test.ts` |
| REQ-16 | Behaviour | Once the deadline has arrived and the total is below the target, the pool can be moved to the expired state. | IX-04 | `expire_pool.test.ts` |
| REQ-17 | Refusal | Expiring a pool before its deadline is refused. | IX-04 | `expire_pool.test.ts` |
| REQ-18 | Refusal | Expiring a fully funded pool is refused until 7 days after its deadline. | IX-04 | `expire_pool.test.ts` |
| REQ-19 | Refusal | Expiring a pool that is not funding is refused. | IX-04 | `expire_pool.test.ts` |
| REQ-20 | Access | A refund is only ever paid to the wallet that made the contribution, whoever sends it. | IX-05 | `claim_refund.test.ts` |
| REQ-21 | Behaviour | A refund from an expired pool moves the contributor's recorded amount from custody back to them. | IX-05 | `claim_refund.test.ts` |
| REQ-22 | Behaviour | A refund closes the contribution record and returns its rent to the contributor. | IX-05 | `claim_refund.test.ts` |
| REQ-23 | Refusal | A refund from a pool that is not expired is refused. | IX-05 | `claim_refund.test.ts` |
| REQ-24 | Refusal | A refund is refused if it was already paid or nothing was recorded. | IX-05 | `claim_refund.test.ts` |
| REQ-25 | Rule | Pool custody always equals recorded contributions minus settled and refunded payouts, whatever else is sent to the vault. | IX-01, 02, 03, 05 | `invariants.test.ts` |
| REQ-26 | Rule | A pool never enters both the settled and the expired state, and leaves neither, except that an expired pool nobody paid into can be cancelled. | IX-03, 04, 06 | `invariants.test.ts` |
| REQ-27 | Rule | An organizer can never withdraw or redirect pooled funds, unless they are also the recipient of a settled pool or a contributor being refunded. | IX-03, 05, 06 | `invariants.test.ts` |
| REQ-28 | Refusal | A pool without a title, or with a title of only whitespace, is refused. | IX-01 | `create_pool.test.ts` |
| REQ-29 | Refusal | A pool whose title is longer than 64 bytes is refused. | IX-01 | `create_pool.test.ts` |
| REQ-30 | Refusal | A pool in any token other than USDC is refused. | IX-01 | `create_pool.test.ts` |
| REQ-31 | Refusal | A deposit below 1 USDC is refused, unless it is exactly the amount still needed. | IX-02 | `contribute.test.ts` |
| REQ-32 | Behaviour | A deposit publishes the contributor's note, which may be empty, with the contribution. | IX-02 | `contribute.test.ts` |
| REQ-33 | Refusal | A deposit with a note longer than 80 bytes is refused. | IX-02 | `contribute.test.ts` |
| REQ-34 | Behaviour | A fully funded pool that is still uncollected 7 days after its deadline can be moved to the expired state by anyone. | IX-04 | `expire_pool.test.ts` |
| REQ-35 | Behaviour | Anyone can send a contributor's refund, several in one transaction, and can first recreate a USDC account the contributor closed. | IX-05 | `claim_refund.test.ts` |
| REQ-36 | Behaviour | A vault is closed and its rent returns to the organizer once the pool owes nothing: at settlement and at the last refund. | IX-03, 05 | `settle_pool.test.ts`, `claim_refund.test.ts` |
| REQ-37 | Access | Only the organizer can cancel a pool. | IX-06 | `cancel_pool.test.ts` |
| REQ-38 | Behaviour | Cancelling a pool that never received a contribution marks it cancelled, closes its vault and returns the vault's rent to the organizer. | IX-06 | `cancel_pool.test.ts` |
| REQ-39 | Refusal | Cancelling a pool that has received a contribution is refused, whatever its state. | IX-06 | `cancel_pool.test.ts` |
| REQ-40 | Rule | A cancelled pool is final: it accepts no deposit, settlement, expiration or second cancellation, and its address cannot be reopened with other terms. | IX-01, 02, 03, 04, 06 | `cancel_pool.test.ts` |
| REQ-41 | Access | A contributor sending their own refund can have it paid into any USDC account they own, and into no account owned by anyone else. | IX-05 | `claim_refund.test.ts` |
| REQ-42 | Rule | USDC sent to a vault outside a deposit is never paid to anyone. It is burned when the vault closes and does not stop it closing. | IX-03, 05, 06 | `settle_pool.test.ts`, `claim_refund.test.ts`, `cancel_pool.test.ts`, `invariants.test.ts` |
| REQ-43 | Behaviour | A contributor can close their record in a paid-out pool and get its rent back. No USDC moves. | IX-07 | `close_record.test.ts` |
| REQ-44 | Refusal | Closing a record is refused for anyone but its contributor, and in any pool that has not paid out. | IX-07 | `close_record.test.ts` |
| REQ-45 | Access | A refund sent by anyone other than the contributor is paid only into the contributor's associated USDC account. | IX-05 | `claim_refund.test.ts` |

### How the rules are tested

REQ-25 to REQ-27 must hold "whatever actions are taken", so they are checked
with random sequences rather than fixed scenarios. `invariants.test.ts` sends
200 valid and invalid actions from the organizer, the recipient and three
contributors at up to twelve pools, moving the clock across their deadlines
and grace periods. The actions include refunds sent by the wrong wallet or
aimed at the wrong wallet, cancellations by everyone, records closed by
wallets that do not own them, and USDC sent straight to vaults.
A reference model written from this specification predicts whether each action
must be accepted or which error it must return. After every action the test
compares vault balances, pool states and wallet balances with the model, and
checks that each vault exists exactly as long as it can still hold money.

The run is seeded and prints its seed, so a failure can be replayed exactly.
This is randomized model-based testing, not coverage-guided fuzzing.

---

## 6. Security model

### Guarantees

- **Conservation of funds.** A vault holds exactly what was contributed, minus
  what was refunded, minus what was settled. Anything else sent to it is
  never paid out and is burned when the vault closes.
- **One-way lifecycle.** A pool leaves `Funding` once, for `Settled`,
  `Expired` or `Cancelled`, and never returns. A pool can be cancelled only
  while it has never held a contribution.
- **Terms are final.** A pool's recipient, target, deadline and title cannot
  be changed, and its address cannot be reused. Not even cancelling frees it,
  so a link that was checked once always leads to the same terms.
- **No organizer authority.** No instruction lets the organizer move, redirect
  or unlock funds. The program has no admin instruction and no pause switch.
  Cancelling works only on a pool with nothing in it. The program's upgrade
  authority is a separate matter; see the known limitations.
- **USDC only.** A pool can only be opened in the USDC mint the program was
  built for, and every user token account is checked against it, so a
  look-alike token cannot be passed off as USDC.
- **Payouts go to the right wallet.** Settlement pays a token account owned by
  the recipient, who must sign. A refund pays a token account owned by the
  wallet stored on the contribution record, so whoever sends the transaction
  cannot send it to anyone else, and cannot pick an account of that wallet
  its owner is not watching.
- **No permanent lock.** If the recipient never collects, the pool becomes
  refundable 7 days after its deadline.

### Design decisions

| Decision | Reason |
|---|---|
| A fully funded pool can be expired only 7 days after its deadline. | At the deadline nobody can expire a successful pool and take the settlement away from the recipient. But a recipient who lost their key, or was entered wrongly, no longer locks the money for good. |
| Refunds need no signature from the contributor. | The record fixes who is paid, so nothing is gained by restricting the sender. An organizer can refund a whole pool, and no deposit waits on someone coming back. |
| A contributor can direct their own refund to any USDC account they own. Anyone else must pay the associated one. | Tying every refund to one address would lock the deposit for good if that account were frozen or its ownership handed away. But only the owner should choose: a stranger could otherwise drop a refund into an account its owner never looks at. |
| Cancelling keeps the pool account. | A pool's address depends only on the organizer and the pool id. Freeing it would let the organizer swap the recipient under a link people already trust. |
| No admin or emergency override. | An override key would be a custodian, which is what the protocol exists to remove. |
| Deposits cannot exceed the remaining amount. | The vault then holds exactly the target at settlement, with nothing left over. |
| Deposits are at least 1 USDC, except the one that completes the pool. | A pool cannot be filled in dust, and no remainder is ever too small to pay. |
| Refunded records and finished vaults are closed; the pool account is kept. | That rent returns to whoever paid it, while the pool's terms and totals stay readable. |
| Stray tokens in a vault are burned, not paid out. | They belong to nobody the program knows. Burning lets the vault close, so nobody can strand the organizer's rent for a fraction of a cent, and no pool ever pays out more than was deposited. |
| A record in a paid-out pool is closed only by its contributor. | It costs them a little rent to keep, and it is their proof of having paid in. Nobody else should be able to remove it. |
| A note is published in an event, not stored in an account. | It costs no rent and cannot affect the pool's state. |
| Expiration is a transaction, not a timer. | Solana has no scheduled execution, so someone must sign. Anyone may. |

### Known limitations

- **An absent recipient delays refunds.** A full pool that is never collected
  can only be refunded 7 days after its deadline. The recipient cannot be
  changed after the pool is created.
- **Direct transfers are lost.** Tokens sent straight to a vault, outside
  `contribute`, are not recorded, cannot be withdrawn, and are burned when the
  vault closes. A burn cannot be undone, not even by upgrading the program.
- **Circle can freeze a vault.** USDC has a freeze authority. A frozen vault
  can neither pay out nor refund until it is unfrozen.
- **The pool's own rent is not returned.** The pool account is never closed,
  so about 0.0024 SOL per pool is spent. A contributor's record in a paid-out
  pool keeps its rent (about 0.0015 SOL) until they close it themselves.
- **The program can be upgraded.** Whoever holds the program's upgrade
  authority can replace its code, and with it every rule above. On devnet
  that is the team's deploy key. Before the program holds real money the
  authority has to be revoked or moved to a multisig.
- **Not audited.** The program has automated tests and reviews but no
  independent security audit. It is for devnet.
- **A refund needs somewhere to go.** If a contributor has no USDC account,
  whoever sends the refund pays about 0.002 SOL to create one, and the
  contributor could later close it and keep that SOL. A contributor whose
  associated account is frozen or was handed to another wallet cannot be
  refunded by someone else and has to send their own refund, naming another
  account. In the app, such a contributor also fails the batch of up to four
  refunds they are sent in; the others can each still take back their own.
  If Circle freezes every USDC account a contributor owns, their refund waits
  until one is usable.
- **Notes are public and permanent.** A note is part of the transaction and
  cannot be edited or removed.
- **Classic SPL Token only.** Token-2022 mints are not supported.
- **One mint per build.** The devnet build accepts devnet USDC and the default
  build accepts mainnet USDC; a single binary does not serve both.

---

## 7. Scope

**In scope for the proof of concept**

- Single-currency (USDC) pools with a fixed target, deadline and recipient.
- Any number of contributors, each making one or more deposits.
- Full settlement to the recipient when the target is met exactly.
- An optional short note with each deposit.
- Permissionless expiration after the deadline, followed by refunds that
  anyone can send and only the contributor can receive.
- Expiration and refunds for a full pool left uncollected for 7 days.
- Cancelling a pool nobody has paid into.
- A web frontend to create pools, share links, contribute, settle and refund.

**Out of scope**

- Other currencies, or swaps during contribution.
- Partial settlements, milestone payouts and protocol fees.
- Governance, dispute resolution and oracle-based conditions.
- Fiat on-ramps and off-ramps, and cross-chain bridging.
- Automated keepers.
- Free-form chat between members, push or email reminders, and an indexer for
  fast pool lists. The app reads accounts and events straight from the chain.

---

## 8. Repository structure

```
paypulse/
├── programs/paypulse/src/
│   ├── lib.rs                  # Entrypoint & instruction dispatch
│   ├── constants.rs            # PDA seeds, the USDC mint and limits
│   ├── custody.rs              # Paying out of a vault, burning strays and closing it
│   ├── errors.rs               # Custom error codes
│   ├── events.rs               # Events for pool state changes and payments
│   ├── state/
│   │   ├── pool.rs             # Pool account & PoolStatus enum
│   │   └── contribution_record.rs
│   └── instructions/
│       ├── create_pool.rs      # IX-01: Create pool & token vault
│       ├── contribute.rs       # IX-02: Deposit USDC
│       ├── settle_pool.rs      # IX-03: Pay the full pool to the recipient
│       ├── expire_pool.rs      # IX-04: Mark a pool expired
│       ├── claim_refund.rs     # IX-05: Refund a contributor's deposit
│       ├── cancel_pool.rs      # IX-06: Withdraw a pool nobody paid into
│       └── close_record.rs     # IX-07: Reclaim a record's rent after a payout
├── tests/
│   ├── create_pool.test.ts     # REQ-01..03, 28..30
│   ├── contribute.test.ts      # REQ-04..10, 31..33
│   ├── settle_pool.test.ts     # REQ-11..15, 36, 42
│   ├── expire_pool.test.ts     # REQ-16..19, 34
│   ├── claim_refund.test.ts    # REQ-20..24, 34..36, 41, 42, 45
│   ├── cancel_pool.test.ts     # REQ-37..40, 42
│   ├── close_record.test.ts    # REQ-43, 44
│   ├── invariants.test.ts      # REQ-25..27, 42, randomized against a reference model
│   └── support/                # Clock travel, USDC funding, pool helpers, model
├── app/                        # Next.js 15 frontend (React 19, Tailwind 4, shadcn/ui)
│   └── src/
│       ├── app/                # Routes: landing, /pools, /create, /pool/[address]
│       ├── components/         # ui (shadcn), chat, pool, landing and one folder per screen
│       ├── config/             # Cluster (localnet or devnet), site and test wallets
│       ├── content/            # All copy and example conversations
│       ├── hooks/              # Data and transaction hooks (TanStack Query)
│       └── lib/                # Program client, PDAs, formatting, chain clock
├── Anchor.toml
├── Cargo.toml
└── package.json
```

---

## 9. Getting started

### Prerequisites
- [Rust](https://rustup.rs/) (the toolchain is pinned in `rust-toolchain.toml`)
- [Solana CLI](https://docs.anza.xyz/cli/install) (tested with 4.2.1)
- [Anchor](https://www.anchor-lang.com/docs/installation) 0.32.1, installed through `avm`
- [Surfpool](https://docs.surfpool.run/install) (tested with 1.0.0)
- [Node.js](https://nodejs.org/) 20+ and [Yarn](https://classic.yarnpkg.com/) 1.x

```bash
yarn install
```

### Program keypair
The program id in `lib.rs` and `Anchor.toml` belongs to one keypair, which is
not in the repository. There are two ways to work with it:

- **Share it.** Get `paypulse-keypair.json` from a teammate and place it at
  `target/deploy/paypulse-keypair.json` before building.
- **Use your own for local testing.** Build once, then run `anchor keys sync`
  so the declared id matches the keypair Anchor generated for you. This
  rewrites `lib.rs` and `Anchor.toml`; do not commit those two changes.

### Build
```bash
anchor build
```

The default build accepts mainnet USDC, which is also what a Surfpool
validator holds because it forks mainnet. A devnet deployment has to be built
for devnet USDC instead:
```bash
anchor build -- --features devnet
```

### Test locally on Surfpool
The tests move the validator's clock past pool deadlines with Surfpool's
`surfnet_timeTravel` and give wallets real USDC with `surfnet_setTokenAccount`,
so they need Surfpool rather than `solana-test-validator`.

In one terminal, start the validator and leave it running:
```bash
yarn localnet
```

In another, build, deploy and run the suite:
```bash
yarn anchor:test
```

Notes:
- The suite can be re-run against the same validator; every test creates its
  own pools and wallets.
- Surfpool must not be started with `--offline`: time travel fails without a
  datasource. With the default public datasource an occasional test pauses for
  about ten seconds; set `SURFPOOL_DATASOURCE_RPC_URL` to your own RPC to avoid it.
- The randomized invariant test prints its seed. Replay a run with
  `FUZZ_SEED=<seed> yarn anchor:test`, and lengthen it with `FUZZ_STEPS=<n>`.

### Lint and format
```bash
yarn lint
yarn format
```

### Run the frontend on localnet
The app talks to the local Surfpool validator by default, so the whole product
can be used without devnet tokens or a browser wallet.

Start the validator and deploy the program (two terminals, as above):
```bash
yarn localnet
```
```bash
anchor build && yarn localnet:deploy
```

Then start the app:
```bash
yarn dev
```
Open [http://localhost:3000](http://localhost:3000).

- **Wallets.** On localnet the connect dialog offers three test wallets (Maya,
  Dev and Sam). Their keys are generated in the browser and kept in local
  storage; they exist only for local testing. Installed wallets such as Phantom
  also appear if they are pointed at `http://127.0.0.1:8899`.
- **Test funds.** The wallet menu has "Get 1,000 test USDC". It airdrops SOL and
  sets a USDC balance with Surfpool's `surfnet_setTokenAccount`. Surfpool forks
  mainnet, so the mint is the real USDC mint address.
- **Deadlines.** To see a pool miss its deadline, move the validator's clock
  forward. The app reads the validator's clock, so it follows along. Add 8
  days (`+ 8*86400`) to see a full pool pass its grace period:
  ```bash
  curl -s http://127.0.0.1:8899 -H 'content-type: application/json' -d "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"surfnet_timeTravel\",\"params\":[{\"absoluteTimestamp\":$(( ($(date +%s) + 7200) * 1000 ))}]}"
  ```
- **After changing the program.** `yarn idl:sync` copies the fresh IDL and types
  into the app.

### Run the frontend against devnet
Copy `app/.env.example` to `app/.env.local` and set:
```bash
NEXT_PUBLIC_SOLANA_CLUSTER=devnet
```
The test wallets and the faucet are hidden on devnet; connect a real wallet that
holds devnet USDC. In a browser without a wallet, the connect dialog offers to
open the page inside Phantom or Solflare, which is how it works on a phone. The
program must be built with the `devnet` feature and deployed to devnet first.

Set `NEXT_PUBLIC_SITE_URL` to the address the app is served from, so that a
shared pool link shows its title, progress and preview image.

### Frontend checks
```bash
yarn app:lint
yarn app:test
yarn build
```
`yarn app:test` runs the unit tests of the app's own logic: which action each
wallet is offered in each pool state, form validation, error messages, the
calendar file and the wallet links. They need no validator.

### Continuous integration
Every pull request runs formatting, the app's unit tests, build, lint and type
check, and `cargo fmt` and Clippy on the program in both its mainnet and
devnet builds (`.github/workflows/ci.yml`). The program's own tests are not
part of it, because they need a Surfpool validator; run them locally as
described above.

---

## License

This project is licensed under the [MIT License](LICENSE).
