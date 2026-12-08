# PayPulse — Conditional Group Payment Protocol on Solana

[![Solana](https://img.shields.io/badge/Solana-Anchor-purple.svg)](https://solana.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Framework](https://img.shields.io/badge/Framework-Next.js%2014-black.svg)](https://nextjs.org)

PayPulse is a conditional group payment protocol on Solana that enables multiple participants to pool USDC toward a shared payment target without granting custody to an organizer.

---

## 1. Overview

In traditional group payment setups, contributors must trust a single organizer with full custody of their funds. If the target is not reached or the organizer disappears, contributors risk losing their money.

**PayPulse provides non-custodial, guaranteed conditional settlement:**
- **Zero Organizer Custody**: Contributed funds reside strictly in a Program Derived Address (PDA) token vault owned by the smart contract.
- **Atomic Full Settlement**: If the exact funding target is reached, the predetermined settlement recipient can atomically claim 100% of the pooled funds.
- **Permissionless Expiration & 100% Refunds**: If the deadline passes without reaching the target, anyone can trigger pool expiration, enabling every contributor to individually reclaim their full USDC deposit.

---

## 2. Protocol State Machine

```
                   ┌───────────────────────────────────────┐
                   │               create_pool             │
                   │ (Organizer sets target, deadline, rec)│
                   └──────────────────┬────────────────────┘
                                      │
                                      ▼
                        ┌───────────────────────────┐
      ┌─────────────────┤      Funding (Active)     │◄────────────────┐
      │                 └─────────────┬─────────────┘                 │
      │                               │                               │
      │ contribute(amount)            │ contribute(amount)            │ contribute(amount)
      │ [pool.total < target]         │ [pool.total == target]        │ [pool.total < target]
      └───────────────────────────────┘                               │
                                      │                               │
                      ┌───────────────┴───────────────┐               │
                      │                               │               │
  [target reached]    ▼                               ▼ [deadline passed & underfunded]
     ┌─────────────────────────────────┐    ┌──────────────────────────────────┐
     │           settle_pool           │    │           expire_pool            │
     │      (Recipient claims funds)   │    │     (Permissionless trigger)     │
     └────────────────┬────────────────┘    └─────────────────┬────────────────┘
                      │                                       │
                      ▼                                       ▼
       ┌─────────────────────────────┐         ┌─────────────────────────────┐
       │           Settled           │         │           Expired           │
       │    (Terminal State - Done)  │         │  (Terminal State - Refunds) │
       └─────────────────────────────┘         └──────────────┬──────────────┘
                                                              │
                                                              ▼
                                                    ┌────────────────────┐
                                                    │    claim_refund    │
                                                    │(Contributors claim)│
                                                    └────────────────────┘
```

---

## 3. Account Models & PDAs

### Program Accounts
- **`Pool`**: Stores pool configuration and accounting state including `organizer`, `recipient`, `usdc_mint`, `pool_id`, `target_amount`, `total_contributed`, `total_refunded`, `deadline`, and `status` (`Funding`, `Settled`, `Expired`).
  - **PDA Seeds**: `["pool", organizer.key().as_ref(), pool_id.to_le_bytes()]`
- **`pool_vault`**: SPL Token Account owned by the Pool PDA.
  - **PDA Seeds**: `["vault", pool.key().as_ref()]`
- **`ContributionRecord`**: Tracks an individual contributor's cumulative deposit and refunded status.
  - **PDA Seeds**: `["contribution", pool.key().as_ref(), contributor.key().as_ref()]`

---

## 4. Program Instructions

| ID | Instruction | Signer | Purpose |
|----|-------------|--------|---------|
| **IX-01** | `create_pool(pool_id, target_amount, deadline)` | Organizer | Creates pool and vault; validates future deadline and non-zero target. |
| **IX-02** | `contribute(amount)` | Contributor | Transfers USDC into vault, increments pool total, updates `ContributionRecord`. |
| **IX-03** | `settle_pool()` | Recipient | Verifies full funding and transfers all USDC directly to designated recipient. |
| **IX-04** | `expire_pool()` | Any Signer | Verifies underfunded deadline expiry and shifts pool status to `Expired`. |
| **IX-05** | `claim_refund()` | Contributor | Reclaims 100% of recorded contribution from vault back to contributor. |

---

## 5. Security & Invariants

- **Conservation of Funds**: The USDC balance held in the pool vault strictly equals `total_contributed - total_refunded` (or zero once settled).
- **One-Way State Machine**: Status transitions `Funding -> Settled` and `Funding -> Expired` are irreversible and mutually exclusive.
- **Non-Custodial Guarantee**: Organizers have zero authority to extract or redirect pool funds. Only recipients can settle funded pools, and only contributors can claim refunds on expired pools.
- **Mint Verification**: Vault and ATA transfers strictly validate that token mints match the designated USDC mint, preventing mock token substitution attacks.
- **Post-Deadline Settlement Protection**: Reaching 100% of the funding target prevents expiration, guaranteeing the recipient cannot be front-run or griefed at the deadline.

---

## 6. Repository Structure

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
│   ├── create_pool.test.ts     # REQ-01..03
│   ├── contribute.test.ts      # REQ-04..10
│   ├── settle_pool.test.ts     # REQ-11..15
│   ├── expire_pool.test.ts     # REQ-16..19
│   ├── claim_refund.test.ts    # REQ-20..24
│   ├── invariants.test.ts      # REQ-25..27, randomized against a reference model
│   └── support/                # Clock travel, mock USDC, pool helpers, model
├── app/                        # Next.js 14 frontend
├── Anchor.toml
├── Cargo.toml
└── package.json
```

---

## 7. Getting Started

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
not in the repository. Get `paypulse-keypair.json` from a teammate and place it
at `target/deploy/paypulse-keypair.json` before building. Without it Anchor
generates a new keypair and the deployed program will not match its declared id.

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

### Run Frontend
```bash
yarn dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## License

This project is licensed under the [MIT License](LICENSE).
