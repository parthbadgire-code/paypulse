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
| **Team** | Parth Badgire, Sidharth Punna, Tatsuki Ogasawara |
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
  target, anyone can mark the pool expired, and each contributor reclaims
  their full deposit themselves.

---

## 2. Actors and use cases

Every actor is an ordinary Solana wallet that signs its own transactions.
Nothing happens automatically: each state change is an explicit transaction.

| Actor | Role |
|---|---|
| **Organizer** | Creates a pool and sets its target, deadline and recipient. |
| **Contributor** | Deposits USDC before the deadline; reclaims it if the pool expires. |
| **Recipient** | Claims the pooled USDC once the target is reached. |
| **Any signer** | Marks an underfunded pool expired after its deadline. |

| ID | Use case | Actor | On-chain effect |
|---|---|---|---|
| UC-01 | Create a payment pool | Organizer | A new pool in the funding state with a zero balance. |
| UC-03 | Contribute USDC | Contributor | USDC moves into pool custody; the pool total and the contributor's record grow. |
| UC-04 | Settle a successful pool | Recipient | All pooled USDC moves to the recipient; the pool becomes settled. |
| UC-05 | Expire an unsuccessful pool | Any signer | The pool becomes expired. |
| UC-06 | Claim a contribution refund | Contributor | The contributor's recorded deposit moves back to them; the record is marked refunded. |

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

There are exactly three paths, each guarded by the pool's state. No instruction
pays the organizer.

```mermaid
flowchart LR
    C[Contributor<br/>USDC account]
    V[(Pool vault)]
    R[Recipient<br/>USDC account]

    C -->|contribute<br/>while funding, before the deadline| V
    V -->|settle_pool<br/>only when total equals target| R
    V -->|claim_refund<br/>only when the pool is expired| C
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
        bool refunded
        u8 bump
    }
```

| Account | Seeds | Created by | Purpose |
|---|---|---|---|
| `Pool` | `["pool", organizer, pool_id (u64 LE)]` | `create_pool` | Configuration, totals and status of one pool. |
| Pool vault | `["vault", pool]` | `create_pool` | SPL token account holding the pool's USDC. Its authority is the `Pool` PDA. |
| `ContributionRecord` | `["contribution", pool, contributor]` | `contribute` (first deposit) | What one wallet has deposited into one pool, and whether it was refunded. |

### 3.4 Pool lifecycle

`Settled` and `Expired` are final. A pool can never be in both, and never
returns to `Funding`.

```mermaid
stateDiagram-v2
    [*] --> Funding : create_pool
    Funding --> Funding : contribute
    Funding --> Settled : settle_pool (total equals target)
    Funding --> Expired : expire_pool (deadline reached, total below target)
    Expired --> Expired : claim_refund
    Settled --> [*]
    Expired --> [*]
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
        C->>P: contribute(amount)
        P->>V: transfer amount from contributor
    end
    R->>P: settle_pool()
    V->>R: transfer the full target
    Note over P: Pool is Settled
```

**Deadline reached first**

```mermaid
sequenceDiagram
    actor C as Contributors
    actor A as Any signer
    participant P as PayPulse program
    participant V as Pool vault

    C->>P: contribute(amount)
    P->>V: transfer amount from contributor
    Note over P,V: Deadline arrives with total below target
    A->>P: expire_pool()
    Note over P: Pool is Expired
    loop each contributor, once
        C->>P: claim_refund()
        V->>C: transfer their recorded deposit
    end
```

---

## 4. Program specification

All amounts are in USDC base units (6 decimals). All times are Unix seconds
read from the cluster clock.

### 4.1 Instructions

| ID | Instruction | Signer | Purpose |
|---|---|---|---|
| IX-01 | `create_pool(pool_id, target_amount, deadline, title)` | Organizer | Open a titled pool and its vault. |
| IX-02 | `contribute(amount)` | Contributor | Deposit USDC into a funding pool. |
| IX-03 | `settle_pool()` | Recipient | Pay a fully funded pool to its recipient. |
| IX-04 | `expire_pool()` | Any signer | Mark an underfunded pool expired after its deadline. |
| IX-05 | `claim_refund()` | Contributor | Return a contributor's deposit from an expired pool. |

Checks are listed in the order the program runs them, so the first one that
fails decides the error.

#### IX-01 `create_pool(pool_id: u64, target_amount: u64, deadline: i64, title: String)`

| Account | Type | Notes |
|---|---|---|
| `organizer` | signer, writable | Pays rent for the pool and the vault. |
| `recipient` | read-only | Any wallet. Stored as the settlement destination; does not sign. |
| `usdc_mint` | SPL mint | Stored on the pool; every later deposit and payout must use it. |
| `pool` | PDA, created | `["pool", organizer, pool_id]` |
| `pool_vault` | PDA, created | `["vault", pool]`, token account for `usdc_mint` owned by `pool`. |
| `token_program`, `system_program` | programs | |

| Check | Error |
|---|---|
| `target_amount > 0` | `InvalidTargetAmount` |
| `title` has a character that is not whitespace | `EmptyTitle` |
| `title` is at most 64 bytes of UTF-8 | `TitleTooLong` |
| `deadline > now` | `DeadlineInPast` |

Effect: the pool is recorded as `Funding` with nothing contributed, under the given title. Emits `PoolCreated`.

#### IX-02 `contribute(amount: u64)`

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
| Pool is `Funding` | `PoolNotFunding` |
| `now < deadline` | `PoolDeadlinePassed` |
| `amount <= target_amount - total_contributed` | `ContributionExceedsTarget` |

Effect: `amount` moves from `contributor_usdc` to the vault, and is added to
`pool.total_contributed` and to the contributor's record. Emits `ContributionMade`.

#### IX-03 `settle_pool()`

| Account | Type | Notes |
|---|---|---|
| `recipient` | signer | Must be `pool.recipient`. |
| `pool` | PDA, writable | |
| `pool_vault` | PDA, writable | |
| `recipient_usdc` | token account, writable | Must hold `pool.usdc_mint` and belong to `recipient`. |
| `token_program` | program | |

| Check | Error |
|---|---|
| Signer is `pool.recipient` | `UnauthorizedRecipient` |
| Pool is `Funding` | `PoolNotFunding` |
| `total_contributed == target_amount` | `TargetNotReached` |

Effect: the whole `total_contributed` moves from the vault to `recipient_usdc`
and the pool becomes `Settled`. Emits `PoolSettled`. There is no deadline
check: a fully funded pool can be settled at any time.

#### IX-04 `expire_pool()`

| Account | Type | Notes |
|---|---|---|
| `caller` | signer | Any wallet. |
| `pool` | PDA, writable | |

| Check | Error |
|---|---|
| Pool is `Funding` | `PoolNotFunding` |
| `now >= deadline` | `DeadlineNotReached` |
| `total_contributed < target_amount` | `TargetAlreadyReached` |

Effect: the pool becomes `Expired`. No tokens move. Emits `PoolExpired`.

#### IX-05 `claim_refund()`

| Account | Type | Notes |
|---|---|---|
| `contributor` | signer | Must be the wallet stored on the record. |
| `pool` | PDA, writable | |
| `pool_vault` | PDA, writable | |
| `contributor_usdc` | token account, writable | Must hold `pool.usdc_mint` and belong to `contributor`. |
| `contribution_record` | PDA, writable | `["contribution", pool, record.contributor]` |
| `token_program` | program | |

| Check | Error |
|---|---|
| Signer is `contribution_record.contributor` | `UnauthorizedContributor` |
| Pool is `Expired` | `PoolNotExpired` |
| Record is not refunded and its amount is above zero | `NothingToRefund` |

Effect: the record's full `amount` moves from the vault to `contributor_usdc`,
the record is marked refunded, and `pool.total_refunded` grows by that amount.
Emits `RefundClaimed`.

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
| `status` | `PoolStatus` | `Funding`, `Settled` or `Expired`. |
| `bump` | `u8` | Bump of the pool PDA. |
| `vault_bump` | `u8` | Bump of the vault PDA. |
| `title` | `String` (up to 64 bytes) | What the pool is for, as the organizer named it. Never empty, fixed at creation. |

**`ContributionRecord`** (82 bytes including the 8-byte discriminator)

| Field | Type | Meaning |
|---|---|---|
| `pool` | `Pubkey` | Pool this record belongs to. |
| `contributor` | `Pubkey` | Wallet that made the deposits. |
| `amount` | `u64` | Sum of this wallet's deposits into the pool. |
| `refunded` | `bool` | Set once the deposit has been paid back. |
| `bump` | `u8` | Bump of the record PDA. |

### 4.3 Errors

| Code | Name | Returned when |
|---|---|---|
| 6000 | `InvalidTargetAmount` | A pool is created with a target of zero. |
| 6001 | `DeadlineInPast` | A pool is created with a deadline that is not in the future. |
| 6002 | `ZeroContributionAmount` | A deposit of zero is attempted. |
| 6003 | `PoolNotFunding` | A deposit, settlement or expiration targets a settled or expired pool. |
| 6004 | `PoolDeadlinePassed` | A deposit arrives at or after the deadline. |
| 6005 | `ContributionExceedsTarget` | A deposit is larger than the amount still needed. |
| 6006 | `UnauthorizedRecipient` | A wallet other than the recipient tries to settle. |
| 6007 | `TargetNotReached` | Settlement is attempted below the target. |
| 6008 | `DeadlineNotReached` | Expiration is attempted before the deadline. |
| 6009 | `TargetAlreadyReached` | Expiration is attempted on a fully funded pool. |
| 6010 | `UnauthorizedContributor` | A wallet claims a refund for someone else's record. |
| 6011 | `PoolNotExpired` | A refund is claimed from a pool that is not expired. |
| 6012 | `NothingToRefund` | A refund was already claimed, or nothing was recorded. |
| 6013 | `MathOverflow` | A running total would overflow. |
| 6014 | `EmptyTitle` | A pool is created with an empty or whitespace-only title. |
| 6015 | `TitleTooLong` | A pool is created with a title longer than 64 bytes. |

### 4.4 Events

| Event | Emitted by | Fields |
|---|---|---|
| `PoolCreated` | `create_pool` | `pool`, `organizer`, `recipient`, `usdc_mint`, `pool_id`, `target_amount`, `deadline`, `title` |
| `ContributionMade` | `contribute` | `pool`, `contributor`, `amount`, `contributor_total`, `pool_total` |
| `PoolSettled` | `settle_pool` | `pool`, `recipient`, `amount` |
| `PoolExpired` | `expire_pool` | `pool`, `total_contributed` |
| `RefundClaimed` | `claim_refund` | `pool`, `contributor`, `amount` |

### 4.5 External programs

| Program | Used by | For |
|---|---|---|
| SPL Token (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) | IX-01 | Initializing the vault token account. |
| | IX-02 | Transfer into the vault, signed by the contributor. |
| | IX-03, IX-05 | Transfer out of the vault, signed by the pool PDA. |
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
| REQ-18 | Refusal | Expiring a fully funded pool is refused, even after its deadline. | IX-04 | `expire_pool.test.ts` |
| REQ-19 | Refusal | Expiring a pool that is not funding is refused. | IX-04 | `expire_pool.test.ts` |
| REQ-20 | Access | A contributor can only claim a refund for their own recorded contribution. | IX-05 | `claim_refund.test.ts` |
| REQ-21 | Behaviour | A refund from an expired pool moves the contributor's recorded amount from custody back to them. | IX-05 | `claim_refund.test.ts` |
| REQ-22 | Behaviour | A refund marks the contribution as refunded. | IX-05 | `claim_refund.test.ts` |
| REQ-23 | Refusal | A refund from a pool that is not expired is refused. | IX-05 | `claim_refund.test.ts` |
| REQ-24 | Refusal | A refund is refused if it was already claimed or nothing was recorded. | IX-05 | `claim_refund.test.ts` |
| REQ-25 | Rule | Pool custody always equals recorded contributions minus settled and refunded payouts. | IX-01, 02, 03, 05 | `invariants.test.ts` |
| REQ-26 | Rule | A pool never enters both the settled and the expired state. | IX-03, 04 | `invariants.test.ts` |
| REQ-27 | Rule | An organizer can never withdraw or redirect pooled funds, unless they are also the recipient of a settled pool or a contributor claiming their own refund. | IX-03, 05 | `invariants.test.ts` |
| REQ-28 | Refusal | A pool without a title, or with a title of only whitespace, is refused. | IX-01 | `create_pool.test.ts` |
| REQ-29 | Refusal | A pool whose title is longer than 64 bytes is refused. | IX-01 | `create_pool.test.ts` |

### How the rules are tested

REQ-25 to REQ-27 must hold "whatever actions are taken", so they are checked
with random sequences rather than fixed scenarios. `invariants.test.ts` sends
200 valid and invalid actions from the organizer, the recipient and three
contributors at up to twelve pools, moving the clock across their deadlines.
A reference model written from this specification predicts whether each action
must be accepted or which error it must return. After every action the test
compares vault balances, pool states and wallet balances with the model.

The run is seeded and prints its seed, so a failure can be replayed exactly.
This is randomized model-based testing, not coverage-guided fuzzing.

---

## 6. Security model

### Guarantees

- **Conservation of funds.** A vault holds exactly what was contributed, minus
  what was refunded, minus what was settled.
- **One-way lifecycle.** `Funding → Settled` and `Funding → Expired` are the
  only transitions, and neither can be undone.
- **No organizer authority.** No instruction lets the organizer move, redirect
  or unlock funds. There is no admin key and no pause switch.
- **Fixed mint.** The mint is stored when the pool is created, and every user
  token account is checked against it, so a different token cannot be
  substituted later.
- **Payouts go to the right wallet.** The settlement and refund destination
  must be a token account owned by the signer who is entitled to the funds.

### Design decisions

| Decision | Reason |
|---|---|
| A fully funded pool cannot be expired, even after its deadline. | Otherwise anyone could expire a successful pool at the deadline and take the settlement away from the recipient. |
| No admin or emergency override. | An override key would be a custodian, which is what the protocol exists to remove. |
| Deposits cannot exceed the remaining amount. | The vault then holds exactly the target at settlement, with nothing left over. |
| Accounts are not closed after settlement or the last refund. | The pool history stays readable for explorers and the frontend. |
| Expiration is a transaction, not a timer. | Solana has no scheduled execution, so someone must sign. Anyone may. |

### Known limitations

- **A funded pool depends on its recipient.** If the recipient loses their key
  after the target is reached, the pool can be neither settled nor expired and
  the funds stay locked.
- **Any SPL mint is accepted.** The program fixes the mint per pool but does
  not require it to be official USDC. The frontend must show contributors
  which mint a pool uses.
- **Direct transfers are not tracked.** Tokens sent straight to a vault,
  outside `contribute`, are not recorded and cannot be withdrawn.
- **No minimum deposit.** A pool can be filled in very small deposits; the
  last contributor must then send the exact remaining amount.
- **Classic SPL Token only.** Token-2022 mints are not supported.

---

## 7. Scope

**In scope for the proof of concept**

- Single-currency (USDC) pools with a fixed target, deadline and recipient.
- Any number of contributors, each making one or more deposits.
- Full settlement to the recipient when the target is met exactly.
- Permissionless expiration after the deadline, followed by individual refunds.
- A web frontend to create pools, share links, contribute, settle and refund.

**Out of scope**

- Other currencies, or swaps during contribution.
- Partial settlements, milestone payouts and protocol fees.
- Governance, dispute resolution and oracle-based conditions.
- Fiat on-ramps and off-ramps, and cross-chain bridging.
- Automated keepers.

---

## 8. Repository structure

```
paypulse/
├── programs/paypulse/src/
│   ├── lib.rs                  # Entrypoint & instruction dispatch
│   ├── constants.rs            # PDA seeds
│   ├── errors.rs               # Custom error codes
│   ├── events.rs               # Events emitted on every state change
│   ├── state/
│   │   ├── pool.rs             # Pool account & PoolStatus enum
│   │   └── contribution_record.rs
│   └── instructions/
│       ├── create_pool.rs      # IX-01: Create pool & token vault
│       ├── contribute.rs       # IX-02: Deposit USDC
│       ├── settle_pool.rs      # IX-03: Pay the full pool to the recipient
│       ├── expire_pool.rs      # IX-04: Mark an underfunded pool expired
│       └── claim_refund.rs     # IX-05: Refund a contributor's deposit
├── tests/
│   ├── create_pool.test.ts     # REQ-01..03, 28, 29
│   ├── contribute.test.ts      # REQ-04..10
│   ├── settle_pool.test.ts     # REQ-11..15
│   ├── expire_pool.test.ts     # REQ-16..19
│   ├── claim_refund.test.ts    # REQ-20..24
│   ├── invariants.test.ts      # REQ-25..27, randomized against a reference model
│   └── support/                # Clock travel, mock USDC, pool helpers, model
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

### Test locally on Surfpool
The tests move the validator's clock past pool deadlines with Surfpool's
`surfnet_timeTravel`, so they need Surfpool rather than `solana-test-validator`.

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
  own pool, wallets and mock USDC mint.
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
  forward. The app reads the validator's clock, so it follows along:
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
holds devnet USDC. The program must be deployed to devnet first.

### Frontend checks
```bash
yarn app:lint
yarn build
```

---

## License

This project is licensed under the [MIT License](LICENSE).
