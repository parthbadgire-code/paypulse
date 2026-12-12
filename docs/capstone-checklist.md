# PayPulse capstone checklist

What is left before submission, and who does it. Written 2026-12-12, after
PR #2 was merged into `main`.

Submission deadline: ____________ (fill in)

> Sections 5 to 7 are based on what a capstone submission usually asks for.
> Check them against the cohort's own submission form.

---

## 1. Done

- [x] Program: 7 instructions (IX-01 to IX-07), 45 requirements, errors 6000 to 6022
- [x] 96 program tests passing on Surfpool, including the random-action invariant test
- [x] Two independent reviews of the program; findings fixed or listed as known limitations
- [x] App: create, contribute, collect, expire and refund, cancel, close record, share
- [x] 80 unit tests for the app, and CI on every pull request
- [x] README: specification, requirements table, security model, known limitations
- [x] Everything merged into `main`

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

---

## 4. Devnet testing with real wallets (owner: Parth, ideally both)

Devnet has no time travel, so plan the deadlines.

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

## 5. Hosting the app (owner: Parth)

- [ ] Deploy `app/` to a host (Vercel is the simplest for Next.js). The repo
      is a yarn workspace with the lockfile at the root, so the project root
      is `app` with files outside it included.
- [ ] Set `NEXT_PUBLIC_SOLANA_CLUSTER=devnet`
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the live address, so shared links show a preview
- [ ] Optional: `NEXT_PUBLIC_RPC_URL` if the public devnet RPC is slow or rate limited
- [ ] Open the live site and repeat one pool from section 4 on it

---

## 6. Phone check (owner: either)

None of this has been seen on a real device.

- [ ] Open a pool link from a chat app: the preview shows title and progress
- [ ] "Open in Phantom" and "Open in Solflare" open the page inside the wallet
- [ ] "Share" opens the phone's share sheet with progress and closing time
- [ ] "Remind me" adds the deadline to the calendar
- [ ] Contribute once from the phone

---

## 7. README and repository (owner: Sidharth, once sections 3 to 5 are done)

- [ ] Status line: replace "Not yet deployed to devnet" with the deployment
- [ ] Program ID with an explorer link (devnet)
- [ ] Live app URL
- [ ] Example transactions from section 4, one per instruction
- [ ] Add the steps that are missing today, written from what actually worked:
      the devnet deploy command, where devnet SOL and USDC come from, how to
      host the app, how to redeploy after a change
- [x] Optional: a `yarn devnet:deploy` script next to `yarn localnet:deploy`
- [ ] Screenshots of the app in the README
- [ ] Decide whether `docs/gaps-and-decisions.md` and this file are committed
      or stay local
- [ ] Delete the merged remote branch `feat/close-the-gaps`

---

## 8. Submission material (owner: both)

- [ ] Demo video: one pool that pays out, one that refunds, and the point of
      the product (nobody holds the money)
- [ ] Pitch or slides, if the form asks for them
- [ ] Repository link, Program ID, live URL and video link in the form
- [ ] Both names on the submission, matching the README
- [ ] Be ready for these questions:
  - Why can anyone send a refund? (The record fixes who is paid.)
  - What if the recipient never collects? (Refundable 7 days after the deadline.)
  - Can the organizer take the money? (No instruction pays the organizer.)
  - What about tokens sent to the vault by mistake? (Burned, never paid out.)
  - Who can change the program? (The upgrade authority; a known limitation.)

---

## 9. Not needed for submission

Already listed as limitations or out of scope in the README.

- Security audit, mainnet, moving the upgrade authority to a multisig
- Anything that needs a server: automatic expiry, reminders, an indexer, chat
- Browser end-to-end tests
- Program tests in CI (they need Surfpool and run locally)
