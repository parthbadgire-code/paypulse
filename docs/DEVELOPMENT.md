# Developing PayPulse

How to build, test, run and deploy the program and the app.

- [Prerequisites](#prerequisites)
- [Program keypair](#program-keypair)
- [Build](#build)
- [Test locally on Surfpool](#test-locally-on-surfpool)
- [Lint and format](#lint-and-format)
- [Run the frontend on localnet](#run-the-frontend-on-localnet)
- [Deploy the program to devnet](#deploy-the-program-to-devnet)
- [Run the frontend against devnet](#run-the-frontend-against-devnet)
- [Host the app](#host-the-app)
- [Frontend checks](#frontend-checks)
- [Continuous integration](#continuous-integration)
- [Repository structure](#repository-structure)


## Prerequisites
- [Rust](https://rustup.rs/) (the toolchain is pinned in `rust-toolchain.toml`)
- [Solana CLI](https://docs.anza.xyz/cli/install) (tested with 4.2.1)
- [Anchor](https://www.anchor-lang.com/docs/installation) 0.32.1, installed through `avm`
- [Surfpool](https://docs.surfpool.run/install) (tested with 1.0.0)
- [Node.js](https://nodejs.org/) 20+ and [Yarn](https://classic.yarnpkg.com/) 1.x

```bash
yarn install
```

## Program keypair
The program id in `lib.rs` and `Anchor.toml` belongs to one keypair, which is
not in the repository. There are two ways to work with it:

- **Share it.** Get `paypulse-keypair.json` from a teammate and place it at
  `target/deploy/paypulse-keypair.json` before building.
- **Use your own for local testing.** Build once, then run `anchor keys sync`
  so the declared id matches the keypair Anchor generated for you. This
  rewrites `lib.rs` and `Anchor.toml`; do not commit those two changes.

## Build
```bash
anchor build
```

The default build accepts mainnet USDC, which is also what a Surfpool
validator holds because it forks mainnet. A devnet deployment is built with
the `devnet` feature, so that it accepts devnet USDC instead. See
[Deploy the program to devnet](#deploy-the-program-to-devnet).

## Test locally on Surfpool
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

## Lint and format
```bash
yarn lint
yarn format
```

## Run the frontend on localnet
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

## Deploy the program to devnet

The program is live on devnet at
[`ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n`](https://explorer.solana.com/address/ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n?cluster=devnet).
These are the steps that put it there, and the ones to repeat for an upgrade.

You need:

- The program keypair at `target/deploy/paypulse-keypair.json` (see
  [Program keypair](#program-keypair)).
- A Solana CLI wallet with devnet SOL, from
  [faucet.solana.com](https://faucet.solana.com). The program is about 325 KB:
  0.84 SOL stays locked as its rent, and about twice that has to be in the
  wallet while the deploy runs.
- For an upgrade, the wallet must be the program's upgrade authority,
  `D9fczUrphgPgJckAAVz7cgWBNmLgvUj364nS8tCK9SAJ`.

Build and deploy in one step:
```bash
yarn devnet:deploy
```
This builds with the `devnet` feature for SBPF v3, which devnet requires
(Solana CLI 4.1 or later), and deploys with a priority fee and retries.
Without the feature the program accepts only mainnet USDC, and every
`create_pool` on devnet fails with `UnsupportedMint`.

Check the result:
```bash
solana program show ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n --url devnet
```

Publish the IDL so explorers can decode the program's instructions. Use
`init` the first time and `upgrade` after an interface change:
```bash
anchor idl init ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n --filepath target/idl/paypulse.json --provider.cluster devnet
```

Notes:
- `yarn anchor:test` rebuilds the default binary into `target/deploy/`. Run
  `yarn devnet:deploy` again before any later devnet deploy; never deploy a
  binary left there by the tests.
- After a change to the program's interface, run `yarn idl:sync` and redeploy
  the app, so both sides agree on the accounts each instruction takes.

### Upgrading to groups

Groups add a field to every pool, so the program that has them cannot read
pools opened before it. Those pools stay on chain but can no longer be settled,
expired or refunded.

1. Check every pool on devnet. **Settle or refund any that still holds USDC
   before the upgrade**: afterwards that USDC is locked.
2. Run `yarn devnet:deploy` with the upgrade authority's wallet. The new
   program is larger, so the wallet needs SOL for the extra rent as well.
3. Upgrade the published IDL, as above.
4. Release the app straight after. The old app cannot open pools or pay in on
   the new program, and the new app cannot on the old one.

The app leaves pools from before the upgrade out of its lists.

## Run the frontend against devnet
Copy `app/.env.example` to `app/.env.local` and set:
```bash
NEXT_PUBLIC_SOLANA_CLUSTER=devnet
```
Then `yarn dev`.

The test wallets and the local faucet are hidden on devnet. Connect a real
wallet that is set to devnet and holds:

- **Devnet SOL** for fees, from [faucet.solana.com](https://faucet.solana.com).
- **Devnet USDC**, from [faucet.circle.com](https://faucet.circle.com): choose
  USDC on Solana Devnet. The wallet menu links to it.

In a browser without a wallet, the connect dialog offers to open the page
inside Phantom or Solflare, which is how it works on a phone.

Devnet's clock cannot be moved. To see a pool miss its deadline, create it
with "Pick a time" a few minutes ahead and wait.

## Host the app

The app is hosted on Vercel at
[paypulse-solana.vercel.app](https://paypulse-solana.vercel.app). It has no
backend of its own: the browser talks to the Solana RPC directly, and the
only part rendered on the server is the preview image of a shared pool link.

- **Project root:** `app`. The repository is a Yarn workspace with one
  lockfile at the top, so dependencies install from the repository root.
  `app/next.config.mjs` sets `outputFileTracingRoot` to the workspace root for
  the same reason.
- **Environment variables:**

  | Variable | Value |
  |---|---|
  | `NEXT_PUBLIC_SOLANA_CLUSTER` | `devnet` |
  | `NEXT_PUBLIC_SITE_URL` | The address the app is served from. Shared pool links use it for their title, progress and preview image. |
  | `NEXT_PUBLIC_RPC_URL` | Optional. An RPC endpoint of your own, if the public devnet one is slow or rate limited. |

## Frontend checks
```bash
yarn app:lint
yarn app:test
yarn build
```
`yarn app:test` runs the unit tests of the app's own logic: which action each
wallet is offered in each pool state, form validation, error messages, the
calendar file and the wallet links. They need no validator.

## Continuous integration
Every pull request runs formatting, the app's unit tests, build, lint and type
check, and `cargo fmt` and Clippy on the program in both its mainnet and
devnet builds (`.github/workflows/ci.yml`). The program's own tests are not
part of it, because they need a Surfpool validator; run them locally as
described above.

## Repository structure

```
paypulse/
├── programs/paypulse/src/
│   ├── lib.rs                  # Entrypoint & instruction dispatch
│   ├── constants.rs            # PDA seeds, the USDC mint and limits
│   ├── custody.rs              # Paying out of a vault, burning strays and closing it
│   ├── errors.rs               # Custom error codes
│   ├── events.rs               # Events for pool state changes and payments
│   ├── state/
│   │   ├── group.rs            # Group account, with its invite key
│   │   ├── member.rs           # Proof that a wallet is in a group
│   │   ├── pool.rs             # Pool account & PoolStatus enum
│   │   └── contribution_record.rs
│   └── instructions/
│       ├── create_pool.rs      # IX-01: Create pool & token vault
│       ├── contribute.rs       # IX-02: Deposit USDC
│       ├── settle_pool.rs      # IX-03: Pay the full pool to the recipient
│       ├── expire_pool.rs      # IX-04: Mark a pool expired
│       ├── claim_refund.rs     # IX-05: Refund a contributor's deposit
│       ├── cancel_pool.rs      # IX-06: Withdraw a pool nobody paid into
│       ├── close_record.rs     # IX-07: Reclaim a record's rent after a payout
│       ├── create_group.rs     # IX-08: Make a group
│       ├── join_group.rs       # IX-09: Join with the invite key
│       └── reset_invite.rs     # IX-10: Replace the invite key
├── tests/
│   ├── create_pool.test.ts     # REQ-01..03, 28..30
│   ├── contribute.test.ts      # REQ-04..10, 31..33
│   ├── settle_pool.test.ts     # REQ-11..15, 36, 42
│   ├── expire_pool.test.ts     # REQ-16..19, 34
│   ├── claim_refund.test.ts    # REQ-20..24, 34..36, 41, 42, 45
│   ├── cancel_pool.test.ts     # REQ-37..40, 42
│   ├── close_record.test.ts    # REQ-43, 44
│   ├── groups.test.ts          # REQ-46..52
│   ├── invariants.test.ts      # REQ-25..27, 42, randomized against a reference model
│   └── support/                # Clock travel, USDC funding, pool helpers, model
├── app/                        # Next.js 15 frontend (React 19, Tailwind 4, shadcn/ui)
│   └── src/
│       ├── app/                # Routes: landing, /groups, /group/[address], /pools, /create, /pool/[address]
│       ├── components/         # ui (shadcn), chat, pool, landing and one folder per screen
│       ├── config/             # Cluster (localnet or devnet), site and test wallets
│       ├── content/            # All copy and example conversations
│       ├── hooks/              # Data and transaction hooks (TanStack Query)
│       └── lib/                # Program client, PDAs, formatting, chain clock
├── Anchor.toml
├── Cargo.toml
└── package.json
```

