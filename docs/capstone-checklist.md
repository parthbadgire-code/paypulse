# PayPulse capstone checklist

What is left before submission, and who does it. Written 2026-12-12, after
PR #2 was merged into `main`. Updated 2026-12-13 against the capstone brief.

**Demo days: Tuesday 15 and Wednesday 16 December 2026.**

## What the brief requires

| Requirement | Status |
|---|---|
| Program deployed to devnet | Done (section 3) |
| Devnet Program ID in the README | Done |
| Specification and architecture diagrams in the README | Done |
| A complete set of tests passing **on devnet** | **Missing** (section 4) |
| A screenshot of the passing tests in the README | **Missing** (section 4) |
| Presentation under 5 minutes, with a demo of the devnet tests passing | Not started (section 9) |
| Individual reflection, one per team member | Not started (section 9) |

---

## 1. Done

- [x] Program: 10 instructions (IX-01 to IX-10), 52 requirements, errors 6000 to 6027
- [x] 117 program tests passing on Surfpool, including the random-action invariant test
- [x] Two independent reviews of the program; findings fixed or listed as known limitations
- [x] App: groups and invite links, create, contribute, collect, expire and refund, cancel, close record, share
- [x] 94 unit tests for the app, and CI on every pull request
- [x] README: specification, requirements table, security model, known limitations
- [ ] Groups merged into `main`, together with the devnet upgrade in section 3

---

## 2. Hand over to Parth (owner: Sidharth)

Parth is doing the deployment and the devnet work, and needs these first.

- [x] Send `target/deploy/paypulse-keypair.json` privately. It is not in git,
      and the program id `ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n`
      belongs to it. Never paste it in a public channel or commit it.
- [x] Ask Parth to read the rules added in PR #2 before presenting
      them: USDC only, 1 USDC minimum, 7 day grace period, cancel, burning of
      stray tokens, refund destination.
- [x] Agree who holds the program's upgrade authority on devnet (the wallet
      that deploys): `D9fczUrphgPgJckAAVz7cgWBNmLgvUj364nS8tCK9SAJ` (Parth's deploy wallet).

---

## 3. Devnet deployment (owner: Parth)

- [x] Pull `main` and place the program keypair at `target/deploy/paypulse-keypair.json`
- [x] Deploy wallet holds enough devnet SOL. The program is about 348 KB:
      about 0.9 SOL of rent, and about 1.8 SOL must be in the wallet while the
      deploy runs. Have 3 SOL to be safe.
- [x] Build **with the devnet feature**, otherwise the program only accepts
      mainnet USDC and every pool creation fails with `UnsupportedMint`:
      `cargo-build-sbf --arch v3 --features devnet --manifest-path programs/paypulse/Cargo.toml --sbf-out-dir target/deploy`
      (Solana CLI 4.1+ / platform-tools v1.54; Devnet requires SBPFv3 `e_machine: 247, e_flags: 0x3`)
- [x] Deploy to devnet with the program keypair (now scripted as `yarn devnet:deploy`):
      - **Program ID:** `ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n`
      - **ProgramData:** `DX66yWiN27HwTd4frNR22NFXCHWzpzrvnxGbqESuGauL` (`324,808` bytes, `0.836826075 SOL` rent)
      - **Upgrade Authority:** `D9fczUrphgPgJckAAVz7cgWBNmLgvUj364nS8tCK9SAJ`
      - **Deployed Slot:** `532078934`
      - **Deploy Tx Signature:** `5yrMCW8s21fm7CmQXyuycxATpMic2KbuxycTiE1g34iNSCMnKhLMWm3GRN5BwHNFvgxdYDXribFazpzpa6ktwmjD`
- [x] Confirm on the explorer that the program exists at the expected id:
      https://explorer.solana.com/address/ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n?cluster=devnet
- [x] Optional: publish the IDL on chain so explorers decode the instructions
      (`anchor idl init` → metadata account `7txoLgrR6t7Da7a3EHFH2q3bojoxNzMrocuf5LSmhUuv`)
- [x] Do not run `yarn anchor:test` between the devnet build and the deploy.
      It rebuilds the default (mainnet USDC) binary over the devnet one.
- [ ] Upgrade devnet to the version with groups, and release the app right
      after. Steps in [upgrading to groups](DEVELOPMENT.md#upgrading-to-groups)

---

## 4. Devnet test suite and screenshot (owner: to agree) — required by the brief

The 117 program tests run only on a local Surfpool validator: they move the
clock and create USDC, and devnet allows neither. The brief asks for tests
passing on devnet, so a second, smaller suite is needed.

- [ ] A wallet with devnet SOL and about 10 devnet USDC from
      [faucet.circle.com](https://faucet.circle.com) to fund the tests
- [ ] Devnet suite: every instruction once against the deployed program, with
      real deadlines a few seconds ahead and a small amount of USDC that is
      sent back after each test
- [ ] The refusals that need no clock: wrong recipient, below 1 USDC, over the
      target, a token other than USDC, a refund aimed at the wrong wallet
- [ ] A `yarn` script that runs it, and a section in the development guide
- [ ] Screenshot of the suite passing, in the README
- [ ] Recording of the suite passing, for demo day
- [ ] State in the README that the 7 day grace period is covered by the local
      suite only, because devnet's clock cannot be moved

---

## 5. Devnet testing by hand, with real wallets (owner: Parth, ideally both)

Devnet has no time travel, so plan the deadlines. One pool exists on devnet
so far (3 of 600 USDC, with a placeholder title). Pools cannot be deleted, so
it will stay in the app's list: give demo pools real titles.

- [ ] Get devnet USDC from Circle's faucet (devnet mint
      `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`) into two or three wallets
- [ ] Run the app with `NEXT_PUBLIC_SOLANA_CLUSTER=devnet`
- [ ] **Pool that pays out:** create, contribute from two wallets until full,
      collect as the recipient
- [ ] **Take back the storage deposit** as a contributor of that paid-out pool
- [ ] **Pool that refunds:** create with "Pick a time" a few minutes ahead,
      contribute less than the target, wait, then "Close the pool and send
      back" in one signature
- [ ] **Cancel:** create a pool, cancel it before anyone pays in
- [ ] **Refusals worth seeing once:** contribute below 1 USDC, contribute more
      than the pool needs, collect as a wallet that is not the recipient
- [ ] Save the transaction signatures of each step for the README
- [ ] Not possible on devnet in a demo: the 7 day grace period for a full,
      uncollected pool. It is covered by the local tests; say so.

---

## 6. Hosting the app (owner: Parth)

- [x] Deploy `app/` to a host: live at https://paypulse-solana.vercel.app
- [x] Set `NEXT_PUBLIC_SOLANA_CLUSTER=devnet` (the live site talks to devnet)
- [ ] Confirm `NEXT_PUBLIC_SITE_URL` is set to the live address, so shared
      links show their preview image
- [ ] Optional: `NEXT_PUBLIC_RPC_URL` if the public devnet RPC is slow or rate limited
- [ ] Open the live site and run one whole pool from section 5 on it
- [ ] Parth to confirm the hosting steps in `docs/DEVELOPMENT.md` match how
      the Vercel project is set up

---

## 7. Phone check (owner: either)

None of this has been seen on a real device.

- [ ] Open a pool link from a chat app: the preview shows title and progress
- [ ] "Open in Phantom" and "Open in Solflare" open the page inside the wallet
- [ ] "Share" opens the phone's share sheet with progress and closing time
- [ ] "Remind me" adds the deadline to the calendar
- [ ] Contribute once from the phone

---

## 8. README and repository (owner: Sidharth)

- [x] Status line: replace "Not yet deployed to devnet" with the deployment
- [x] Program ID with an explorer link (devnet)
- [x] Live app URL
- [x] Shorter README: reference detail moved to `docs/SPECIFICATION.md`,
      `docs/SECURITY.md` and `docs/DEVELOPMENT.md`, diagrams redrawn
- [x] Add the steps that were missing: the devnet deploy command, where
      devnet SOL and USDC come from, how to host the app, how to redeploy
      after a change
- [ ] Screenshot of the passing devnet tests (from section 4)
- [ ] Example transactions from section 5, one per instruction
- [x] Optional: a `yarn devnet:deploy` script next to `yarn localnet:deploy`
- [ ] Screenshots of the app in the README
- [x] This file is committed
- [ ] Decide whether `docs/gaps-and-decisions.md` is committed or stays local
- [ ] Delete the merged remote branches `feat/close-the-gaps` and
      `feat/program-and-app`

---

## 9. Presentation and submission (owner: both)

From the brief: each team presents live in under 5 minutes, and every member
contributes to preparing it, though not everyone has to speak.

- [ ] Presentation under 5 minutes: the problem, the solution, then the demo
- [ ] At most 5 slides, or the live app in their place
- [ ] Demo of the devnet tests passing. A recording is allowed and safer.
- [ ] Rehearse once with a timer, and have the screen ready to share
- [ ] Submit the link to the GitHub repository once sections 4 and 8 are done
- [ ] Individual reflection (Google Doc or PDF), one each, on your own
      contribution: Sidharth
- [ ] Individual reflection: Parth
- [ ] Be ready for these questions:
  - Why can anyone send a refund? (The record fixes who is paid.)
  - What if the recipient never collects? (Refundable 7 days after the deadline.)
  - Can the organizer take the money? (No instruction pays the organizer.)
  - What about tokens sent to the vault by mistake? (Burned, never paid out.)
  - Who can change the program? (The upgrade authority; a known limitation.)

---

## 10. Not needed for submission

Already listed as limitations or out of scope in the README.

- Security audit, mainnet, moving the upgrade authority to a multisig
- Anything that needs a server: automatic expiry, reminders, an indexer, chat
- Browser end-to-end tests
- Program tests in CI (they need Surfpool and run locally)
