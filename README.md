# PayPulse

**Group payments where nobody holds the money.** A conditional payment protocol on Solana.

[![CI](https://github.com/parthbadgire-code/paypulse/actions/workflows/ci.yml/badge.svg)](https://github.com/parthbadgire-code/paypulse/actions/workflows/ci.yml)
[![Solana](https://img.shields.io/badge/Solana-devnet-9945FF.svg)](https://explorer.solana.com/address/ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n?cluster=devnet)
[![Anchor](https://img.shields.io/badge/Anchor-0.32-blue.svg)](https://www.anchor-lang.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

A group pools USDC toward one payment. The pool has a fixed target, a deadline
and a recipient chosen up front. If the target is reached, the recipient
collects all of it. If the deadline comes first, every contributor gets their
own deposit back. The organizer never has access to the money.

| | |
|---|---|
| **Live app** | [paypulse-solana.vercel.app](https://paypulse-solana.vercel.app) |
| **Program ID** | [`ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n`](https://explorer.solana.com/address/ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n?cluster=devnet) |
| **Network** | Solana devnet |
| **Category** | Payments |
| **Stack** | Rust, Anchor 0.32, SPL Token, Next.js 15 |
| **Team** | Parth Badgire & Sidharth Punna |

## Contents

- [The problem](#the-problem)
- [How it works](#how-it-works)
- [Architecture](#architecture)
- [Rules the program enforces](#rules-the-program-enforces)
- [Security model](#security-model)
- [Tests](#tests)
- [Deployment](#deployment)
- [Try it](#try-it)
- [Run it locally](#run-it-locally)
- [Scope](#scope)
- [Documentation](#documentation)

---

## The problem

When a group collects money for a shared payment, someone holds it. If the
goal is not reached, or that person disappears, everyone depends on them to
give it back.

PayPulse removes the holder:

- **No organizer custody.** Deposits sit in a token account only the program
  can move. The organizer who opens a pool has no authority over it.
- **All or nothing.** The recipient is paid only when contributions equal the
  target exactly, and then gets the whole amount in one transaction.
- **Refunds without permission.** Once the deadline passes short of the
  target, anyone can expire the pool and anyone can send the refunds. Each one
  can only go back to the wallet that paid it in.
- **No stuck money.** A full pool its recipient has not collected 7 days after
  the deadline can be expired and refunded like any other.

---

## How it works

Every actor is an ordinary Solana wallet. Nothing happens automatically: each
step is a transaction someone signs.

| Actor | Role |
|---|---|
| **Organizer** | Opens a pool and sets its title, target, deadline and recipient. Can cancel it while nobody has paid in. |
| **Contributor** | Deposits USDC before the deadline, with an optional note. Gets it back if the pool expires. |
| **Recipient** | Collects the pool once the target is reached. |
| **Anyone** | Expires a pool when the rules allow it, and sends refunds to contributors. |

The program has seven instructions:

| ID | Instruction | Signer | What it does |
|---|---|---|---|
| IX-01 | `create_pool(pool_id, target_amount, deadline, title)` | Organizer | Opens a pool and its vault. |
| IX-02 | `contribute(amount, note)` | Contributor | Deposits USDC into a funding pool. |
| IX-03 | `settle_pool()` | Recipient | Pays a full pool to its recipient. |
| IX-04 | `expire_pool()` | Anyone | Marks a pool expired once its deadline allows it. |
| IX-05 | `claim_refund()` | Anyone | Returns one contributor's deposit from an expired pool. |
| IX-06 | `cancel_pool()` | Organizer | Withdraws a pool nobody has paid into. |
| IX-07 | `close_record()` | Contributor | Reclaims the rent of a record after a payout. |

Accounts, checks and errors for each one are in the
[specification](docs/SPECIFICATION.md#instructions).

---

## Architecture

### System

Wallets sign transactions built by the web app. The program owns the pool
state and is the only authority over the vault. It moves USDC by calling the
SPL Token program.

```mermaid
flowchart LR
    W(["Wallets<br/>organizer, contributors, recipient"])
    APP["Web app<br/>Next.js"]

    subgraph SOL["Solana"]
        direction LR
        PROG["PayPulse program"]
        TOKEN["SPL Token program"]
        STATE[("Pool and<br/>contribution records")]
        VAULT[("Vault<br/>USDC token account")]
    end

    W -- sign --> APP
    APP -- transactions --> PROG
    APP -. reads .-> STATE
    PROG -- writes --> STATE
    PROG -- transfer requests --> TOKEN
    TOKEN -- moves USDC --> VAULT
```

### Where USDC can move

There are exactly three paths, each guarded by the pool's state. No
instruction pays the organizer.

```mermaid
flowchart LR
    C["Contributor"]
    V[("Vault")]
    R["Recipient"]

    C -- "contribute<br/>while funding" --> V
    V -- "settle_pool<br/>when the pool is full" --> R
    V -- "claim_refund<br/>when the pool expired" --> C
```

Anything sent to a vault outside `contribute` is never paid out. It is burned
when the vault closes.

### Accounts

```mermaid
erDiagram
    POOL ||--|| VAULT : "is the only authority of"
    POOL ||--o{ CONTRIBUTION_RECORD : "has one per contributor"

    POOL {
        Pubkey organizer
        Pubkey recipient
        u64 target_amount
        u64 total_contributed
        u64 total_refunded
        i64 deadline
        PoolStatus status
        String title
    }
    VAULT {
        u64 amount "USDC held for the pool"
    }
    CONTRIBUTION_RECORD {
        Pubkey contributor
        u64 amount "sum of their deposits"
    }
```

| Account | Seeds | Created by | Purpose |
|---|---|---|---|
| `Pool` | `["pool", organizer, pool_id]` | `create_pool` | Terms, totals and status of one pool. Never closed, so its address cannot be reused with other terms. |
| Vault | `["vault", pool]` | `create_pool` | SPL token account holding the pool's USDC. Closed at payout, with the last refund, or on cancellation. |
| `ContributionRecord` | `["contribution", pool, contributor]` | `contribute` | What one wallet deposited into one pool. Closed by its refund, or by its contributor after a payout. |

When an account is closed its rent returns to whoever paid it. Full layouts
are in the [specification](docs/SPECIFICATION.md#account-data).

### Pool lifecycle

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Funding : create_pool
    Funding --> Settled : settle_pool
    Funding --> Expired : expire_pool
    Funding --> Cancelled : cancel_pool
    Expired --> Cancelled : cancel_pool, if it expired empty
```

| State | How a pool gets there | What can still happen |
|---|---|---|
| `Funding` | It is created. | `contribute`, until the deadline or the target. |
| `Settled` | The recipient settles a full pool. | Contributors may `close_record`. |
| `Expired` | Anyone expires it: after the deadline if it is short, or 7 days after the deadline if it is full and uncollected. | `claim_refund`, once per contributor. |
| `Cancelled` | The organizer cancels a pool that never received a contribution. | Nothing. |

A pool never returns to `Funding` and is never in two states.

### Flow

```mermaid
sequenceDiagram
    actor O as Organizer
    actor C as Contributors
    actor R as Recipient
    participant P as PayPulse program
    participant V as Vault

    O->>P: create_pool
    P->>V: open an empty vault
    loop before the deadline
        C->>P: contribute
        P->>V: USDC in
    end

    alt target reached
        R->>P: settle_pool
        V->>R: the whole pool
    else deadline passes first
        C->>P: expire_pool (anyone can send it)
        loop each contributor, once
            C->>P: claim_refund (anyone can send it)
            V->>C: their own deposit
        end
    end
    Note over P,V: the vault is closed once it is empty
```

---

## Rules the program enforces

- **Pools are USDC only**, with a target above zero, a deadline in the future
  and a title of 1 to 64 bytes. These terms can never be changed.
- **Deposits** are accepted only while the pool is funding and before the
  deadline. A deposit is at least 1 USDC, unless it is exactly what the pool
  still needs, and never more than that. It can carry a note of up to 80 bytes.
- **Settlement** is only for the recipient and only when the total equals the
  target. It pays the whole pool at once.
- **Expiration** is open to anyone: after the deadline if the pool is short,
  or 7 days after the deadline if it is full and uncollected.
- **Refunds** can be sent by anyone but are paid only to the wallet that made
  the deposit, once. Sent by someone else, a refund lands in that wallet's
  associated USDC account.
- **Cancellation** is only for the organizer and only while the pool has never
  received a contribution.
- **Vaults** are closed when their pool is paid out, fully refunded or
  cancelled, and their rent returns to the organizer.

These are written as 45 numbered requirements, each mapped to the instruction
that enforces it and the test that checks it:
[requirements and tests](docs/SPECIFICATION.md#requirements-and-tests).

---

## Security model

- **Conservation of funds.** A vault holds exactly what was contributed, minus
  what was refunded, minus what was settled.
- **No organizer authority.** No instruction lets the organizer move, redirect
  or unlock funds. There is no admin instruction and no pause switch.
- **Payouts go to the right wallet.** Settlement pays the recipient, who must
  sign. A refund pays the wallet stored with the deposit, whoever sends it.
- **Terms are final.** A pool's recipient, target, deadline and title cannot
  change, and its address cannot be reused, so a link checked once always
  leads to the same terms.
- **No permanent lock.** An uncollected pool becomes refundable 7 days after
  its deadline.

What it does not protect against:

- The program can be upgraded by its upgrade authority, which on devnet is the
  team's deploy wallet.
- Circle can freeze USDC accounts, including a vault.
- The program has automated tests and two independent reviews, but no
  security audit. It is for devnet.

The reasoning behind each design decision and the full list of limitations are
in [SECURITY.md](docs/SECURITY.md).

---

## Tests

| Suite | What it covers | Result |
|---|---|---|
| Program, on a local [Surfpool](https://surfpool.run) validator | Every instruction, every requirement and every refusal, with real USDC and a movable clock. | 96 passing |
| App unit tests | Which action each wallet is offered in each pool state, form validation, error messages. | 80 passing |

One of the program tests is randomized: it sends 200 valid and invalid actions
at up to twelve pools and compares the chain with a reference model after each
one, checking that no vault ever holds more or less than it should.

```bash
yarn localnet        # terminal 1: start the validator
yarn anchor:test     # terminal 2: build, deploy and run the program tests
yarn app:test        # the app's unit tests, no validator needed
```

Every pull request runs formatting, lint, type check, the app's tests and
build, and Clippy on both builds of the program.

---

## Deployment

The program runs on Solana devnet, built to accept devnet USDC.

| | |
|---|---|
| **Program** | [`ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n`](https://explorer.solana.com/address/ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n?cluster=devnet) |
| **Deploy transaction** | [`5yrMCW8s…ktwmjD`](https://explorer.solana.com/tx/5yrMCW8s21fm7CmQXyuycxATpMic2KbuxycTiE1g34iNSCMnKhLMWm3GRN5BwHNFvgxdYDXribFazpzpa6ktwmjD?cluster=devnet) |
| **Upgrade authority** | [`D9fczUrphgPgJckAAVz7cgWBNmLgvUj364nS8tCK9SAJ`](https://explorer.solana.com/address/D9fczUrphgPgJckAAVz7cgWBNmLgvUj364nS8tCK9SAJ?cluster=devnet) |
| **On-chain IDL** | [`7txoLgrR6t7Da7a3EHFH2q3bojoxNzMrocuf5LSmhUuv`](https://explorer.solana.com/address/7txoLgrR6t7Da7a3EHFH2q3bojoxNzMrocuf5LSmhUuv?cluster=devnet) |
| **USDC mint** | [`4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`](https://explorer.solana.com/address/4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU?cluster=devnet) (Circle's devnet USDC) |
| **App** | [paypulse-solana.vercel.app](https://paypulse-solana.vercel.app) |

How to deploy or upgrade it is in the
[development guide](docs/DEVELOPMENT.md#deploy-the-program-to-devnet).

---

## Try it

1. Set a wallet such as Phantom or Solflare to **devnet**.
2. Get devnet SOL from [faucet.solana.com](https://faucet.solana.com) and
   devnet USDC from [faucet.circle.com](https://faucet.circle.com) (USDC on
   Solana Devnet).
3. Open [paypulse-solana.vercel.app](https://paypulse-solana.vercel.app) and
   connect. On a phone, the connect dialog opens the page inside the wallet.
4. Start a pool, share its link, and pay in from a second wallet.

---

## Run it locally

You need [Rust](https://rustup.rs/), the
[Solana CLI](https://docs.anza.xyz/cli/install),
[Anchor](https://www.anchor-lang.com/docs/installation) 0.32.1,
[Surfpool](https://docs.surfpool.run/install), Node.js 20+ and Yarn 1.x.

```bash
yarn install
yarn localnet                          # terminal 1: local validator
anchor build && yarn localnet:deploy   # terminal 2: build and deploy
yarn dev                               # the app, at http://localhost:3000
```

On localnet the app offers three test wallets and a "Get 1,000 test USDC"
button, so no browser wallet or devnet tokens are needed. The program id
belongs to a keypair that is not in the repository; the
[development guide](docs/DEVELOPMENT.md#program-keypair) explains how to work
with it, and covers testing, linting, the devnet deploy and hosting.

---

## Scope

**In scope:** USDC pools with a fixed target, deadline and recipient; any
number of contributors and deposits; full settlement when the target is met;
permissionless expiration and refunds; cancelling an unused pool; a web app to
create pools, share them, contribute, settle and refund.

**Out of scope:** other currencies and swaps, partial or milestone payouts,
protocol fees, governance and disputes, fiat ramps, bridging, automated
keepers, chat, reminders and an indexer. The app reads accounts and events
straight from the chain.

---

## Documentation

| Document | What is in it |
|---|---|
| [Specification](docs/SPECIFICATION.md) | Each instruction's accounts and checks, account layouts, errors 6000 to 6022, events, and the 45 requirements with their tests. |
| [Security model](docs/SECURITY.md) | Guarantees, design decisions and known limitations. |
| [Development guide](docs/DEVELOPMENT.md) | Build, test, run, deploy to devnet, host the app, repository structure. |
| [Capstone checklist](docs/capstone-checklist.md) | What is left before submission. |
| [App design](app/DESIGN.md) | The app's visual system. |

## License

MIT. See [LICENSE](LICENSE).
