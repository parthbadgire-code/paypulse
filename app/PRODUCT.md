# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who collect money as a group and already have a Solana wallet. Confirmed
by the team as serving all three equally:

- Friends and informal groups pooling for a trip, a gift, a booking or a deposit.
- Communities and creators running group buys, event deposits or goal-based collections among people who do not know each other.
- Teams and DAOs paying a vendor, contractor or shared bill together.

Each pool has three roles, and one person can hold more than one: the
organizer who sets it up, contributors who deposit, and the recipient who is
paid. Contributors usually arrive from a shared pool link, not the home page.

## Product Purpose

PayPulse lets a group pool USDC toward a shared payment without anyone holding
the money. A pool has a fixed target, a deadline and a recipient chosen up
front. If the target is reached, the recipient claims all of it. If the
deadline arrives first, each contributor takes their own deposit back.

Success for a visitor: they understand the all-or-nothing guarantee, create or
open a pool, and complete their part (create, contribute, settle or refund)
without help.

## Positioning

The organizer never has custody. Deposits sit in an account only the program
can move, and there are exactly two ways out: the whole target to the named
recipient, or each deposit back to the wallet it came from. There is no admin
key, no pause switch and no fee.

## Operating Context

- A pool is shared as a link; the pool page is where most people first meet the product.
- Every step is a wallet-signed transaction. Nothing happens automatically, including expiry: after the deadline someone has to mark the pool expired, and anyone can.
- Amounts are USDC. Deadlines are dates and times.
- Runs against a local Surfpool validator today; devnet deployment is planned.

## Capabilities and Constraints

- Five actions: create a pool, contribute, settle, expire, claim refund.
- A pool is in one of three states: Funding, Settled, Expired. Settled and Expired are final.
- A contribution cannot exceed the amount still needed, so a pool is filled exactly.
- A fully funded pool cannot be expired, even after its deadline.
- Contributors can deposit more than once; each wallet's total is recorded.
- Only the recipient can settle. Only a contributor can claim their own refund.
- Events exist for every action (created, contributed, settled, expired, refunded) and can drive a history feed.
- Known limitations to state honestly, never hide: if the recipient loses their key after the target is reached the funds stay locked; any SPL token mint can be used for a pool, so the page must show which mint a pool uses.
- Frontend stack already chosen: Next.js 15 (app router), React 19, Tailwind CSS 4, Solana wallet adapter, Anchor TypeScript client. The team asked for shadcn/ui components and Lenis smooth scrolling.
- Not built: fees, partial payouts, other currencies, fiat on-ramps, notifications.

## Brand Commitments

- Name: PayPulse. No logo exists; use a text wordmark for now.
- Colors are open; the team asked for a considered brand palette.
- Voice: written like a real product, in plain words, for people who already use a wallet.

## Evidence on Hand

- The program itself: specification, diagrams and 39 passing tests in the repository README.
- Program ID `ESojaci83vnvNHYboJEuE2RPnZneC9yX6q7zMUPDuF1n` (local build; not yet on devnet).
- No customers, testimonials, usage numbers, audits or press. Do not invent any.

## Product Principles

1. Say exactly where the money is and who can move it, at every step.
2. Both outcomes are good outcomes: a refund is the product working, not failing.
3. Each role sees only the action that is theirs to take right now.
4. Never promise more than the program enforces.
