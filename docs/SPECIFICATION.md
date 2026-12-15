# PayPulse program specification

The reference for the on-chain program: every instruction with its accounts
and checks, the account layouts, errors, events, and the numbered requirements
with the test that covers each one.

For the overview and the architecture diagrams see the [README](../README.md).
For the guarantees, design decisions and known limitations see
[SECURITY.md](SECURITY.md).

- [Instructions](#instructions)
- [Account data](#account-data)
- [Errors](#errors)
- [Events](#events)
- [External programs](#external-programs)
- [Requirements and tests](#requirements-and-tests)

All amounts are in USDC base units (6 decimals). All times are Unix seconds
read from the cluster clock.

## Instructions

| ID | Instruction | Signer | Purpose |
|---|---|---|---|
| IX-01 | `create_pool(pool_id, target_amount, deadline, title)` | Organizer | Open a titled pool and its vault. |
| IX-02 | `contribute(amount, note)` | Contributor | Deposit USDC into a funding pool, with an optional note. |
| IX-03 | `settle_pool()` | Recipient | Pay a fully funded pool to its recipient. |
| IX-04 | `expire_pool()` | Any signer | Mark a pool expired once its deadline allows it. |
| IX-05 | `claim_refund()` | Any signer | Return a contributor's deposit from an expired pool. |
| IX-06 | `cancel_pool()` | Organizer | Withdraw a pool nobody has paid into. |
| IX-07 | `close_record()` | Contributor | Reclaim the rent of a record in a paid-out pool. |
| IX-08 | `create_group(group_id, name, invite_key)` | Group creator | Make a group, with its creator as the first member. |
| IX-09 | `join_group()` | New member and invite key | Make a wallet a member of a group. |
| IX-10 | `reset_invite(invite_key)` | Group creator | Replace a group's invite key. |

Checks are listed in the order the program runs them, so the first one that
fails decides the error. Checks on the accounts themselves, marked (Anchor),
run before the program's own.

Every instruction that names the vault takes it as an unchecked account pinned
by its seeds. The vault stops existing when its pool is paid out, fully
refunded or cancelled, and a typed token account would then fail to load
before the instruction could say why it refuses.

### IX-01 `create_pool(pool_id: u64, target_amount: u64, deadline: i64, title: String)`

| Account | Type | Notes |
|---|---|---|
| `organizer` | signer, writable | Pays rent for the pool and the vault. |
| `membership` | `Member` | The organizer's membership. Its group becomes the pool's group. |
| `recipient` | read-only | Any wallet. Stored as the settlement destination; does not sign. |
| `usdc_mint` | SPL mint | Must be the USDC mint the program was built for. Stored on the pool. |
| `pool` | PDA, created | `["pool", organizer, pool_id]` |
| `pool_vault` | PDA, created | `["vault", pool]`, token account for `usdc_mint` owned by `pool`. |
| `token_program`, `system_program` | programs | |

| Check | Error |
|---|---|
| `membership` exists | `AccountNotInitialized` (Anchor) |
| `membership` is the organizer's | `NotGroupMember` |
| `usdc_mint` is USDC | `UnsupportedMint` |
| `target_amount > 0` | `InvalidTargetAmount` |
| `title` has a character that is not whitespace | `EmptyTitle` |
| `title` is at most 64 bytes of UTF-8 | `TitleTooLong` |
| `deadline > now` | `DeadlineInPast` |

Effect: the pool is recorded as `Funding` with nothing contributed, under the
given title and in the group of `membership`. Emits `PoolCreated`.

### IX-02 `contribute(amount: u64, note: String)`

| Account | Type | Notes |
|---|---|---|
| `contributor` | signer, writable | Pays rent for the record on their first deposit. |
| `pool` | PDA, writable | |
| `membership` | `Member` | The contributor's membership in `pool.group`. |
| `pool_vault` | PDA, writable | |
| `contributor_usdc` | token account, writable | Must hold `pool.usdc_mint` and belong to `contributor`. |
| `contribution_record` | PDA, created if missing | `["contribution", pool, contributor]` |
| `token_program`, `system_program` | programs | |

| Check | Error |
|---|---|
| `membership` exists | `AccountNotInitialized` (Anchor) |
| `membership` is the contributor's, in `pool.group` | `NotGroupMember` |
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

### IX-03 `settle_pool()`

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

### IX-04 `expire_pool()`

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

### IX-05 `claim_refund()`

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

### IX-06 `cancel_pool()`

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

### IX-07 `close_record()`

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

### IX-08 `create_group(group_id: u64, name: String, invite_key: Pubkey)`

| Account | Type | Notes |
|---|---|---|
| `creator` | signer, writable | Pays rent for both accounts. |
| `group` | PDA, created | `["group", creator, group_id]` |
| `membership` | PDA, created | `["member", group, creator]` |
| `system_program` | program | |

| Check | Error |
|---|---|
| `name` has a character that is not whitespace | `EmptyGroupName` |
| `name` is at most 64 bytes of UTF-8 | `GroupNameTooLong` |

Effect: the group is stored with its name and invite key, and its creator is
its first member. Emits `GroupCreated` and `MemberJoined`.

### IX-09 `join_group()`

| Account | Type | Notes |
|---|---|---|
| `wallet` | signer, writable | The new member. Pays rent for the membership. |
| `invite` | signer | Must be `group.invite_key`. |
| `group` | `Group` | |
| `membership` | PDA, created | `["member", group, wallet]` |
| `system_program` | program | |

| Check | Error |
|---|---|
| The wallet is not a member yet | System Program: the address is taken |
| `invite` is `group.invite_key` | `InvalidInvite` |

Effect: `wallet` is a member of `group`. Emits `MemberJoined`.

The invite key signs, rather than being sent as an argument, so nothing in the
transaction lets anyone else join.

### IX-10 `reset_invite(invite_key: Pubkey)`

| Account | Type | Notes |
|---|---|---|
| `creator` | signer | Must be `group.creator`. |
| `group` | `Group`, writable | |

| Check | Error |
|---|---|
| Signer is `group.creator` | `UnauthorizedCreator` |

Effect: only the new key can be used to join from now on. Members stay. Emits
`InviteReset`.

## Account data

**`Group`** (149 bytes including the 8-byte discriminator)

| Field | Type | Meaning |
|---|---|---|
| `creator` | `Pubkey` | Wallet that made the group. Can only replace the invite key. |
| `group_id` | `u64` | Identifier chosen by the creator, unique per creator. |
| `invite_key` | `Pubkey` | Public half of the key inside the invite link. |
| `bump` | `u8` | Bump of the group PDA. |
| `name` | `String` (up to 64 bytes) | Never empty, fixed at creation. |

**`Member`** (73 bytes including the 8-byte discriminator)

| Field | Type | Meaning |
|---|---|---|
| `group` | `Pubkey` | Group the wallet belongs to. |
| `wallet` | `Pubkey` | The member. |
| `bump` | `u8` | Bump of the membership PDA. |

**`Pool`** (247 bytes including the 8-byte discriminator)

| Field | Type | Meaning |
|---|---|---|
| `group` | `Pubkey` | Group the pool was opened in. Only its members can pay in. |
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
| `MAX_GROUP_NAME_LEN` | 64 bytes | Longest group name. |
| `MAX_NOTE_LEN` | 80 bytes | Longest deposit note. |
| `SETTLEMENT_GRACE_PERIOD` | 604,800 seconds (7 days) | Time after the deadline in which only the recipient can close a full pool. |

## Errors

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
| 6023 | `EmptyGroupName` | A group is created with an empty or whitespace-only name. |
| 6024 | `GroupNameTooLong` | A group is created with a name longer than 64 bytes. |
| 6025 | `NotGroupMember` | A wallet opens a pool or pays in with a membership that belongs to another wallet or another group. |
| 6026 | `InvalidInvite` | A wallet tries to join with a key that is not the group's current invite. |
| 6027 | `UnauthorizedCreator` | A wallet other than the group's creator tries to replace the invite. |

Some refusals come from Anchor or another program rather than from this list:

- A refund for a record that does not exist, because nothing was deposited or
  it was already refunded, fails with `AccountNotInitialized` (3012). If
  someone has since sent SOL to the closed record's address it fails with
  `AccountOwnedByWrongProgram` (3007) instead.
- A wallet that is not a member has no membership account to pass, so opening a
  pool or paying in fails with `AccountNotInitialized` (3012) on `membership`.
- Joining a group twice fails in the System Program, because the membership
  already exists.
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

## Events

| Event | Emitted by | Fields |
|---|---|---|
| `PoolCreated` | `create_pool` | `pool`, `group`, `organizer`, `recipient`, `usdc_mint`, `pool_id`, `target_amount`, `deadline`, `title` |
| `ContributionMade` | `contribute` | `pool`, `contributor`, `amount`, `note`, `contributor_total`, `pool_total` |
| `PoolSettled` | `settle_pool` | `pool`, `recipient`, `amount` |
| `PoolExpired` | `expire_pool` | `pool`, `total_contributed` |
| `RefundClaimed` | `claim_refund` | `pool`, `contributor`, `amount` |
| `PoolCancelled` | `cancel_pool` | `pool`, `organizer` |
| `GroupCreated` | `create_group` | `group`, `creator`, `group_id`, `name` |
| `MemberJoined` | `create_group`, `join_group` | `group`, `wallet` |
| `InviteReset` | `reset_invite` | `group` |

`close_record` emits no event, and no event reports an amount burned from a
vault. Both show in the transaction itself.

## External programs

| Program | Used by | For |
|---|---|---|
| SPL Token (`TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA`) | IX-01 | Initializing the vault token account. |
| | IX-02 | Transfer into the vault, signed by the contributor. |
| | IX-03, IX-05 | Transfer out of the vault, signed by the pool PDA. |
| | IX-03, IX-05, IX-06 | Burning stray tokens and closing the vault, signed by the pool PDA. |
| System Program | IX-01, IX-02, IX-08, IX-09 | Creating pools, vaults, contribution records, groups and memberships. |


## Requirements and tests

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
| REQ-46 | Behaviour | A group is stored with its name and invite key, and its creator is its first member. | IX-08 | `groups.test.ts` |
| REQ-47 | Refusal | A group whose name is empty, only whitespace or longer than 64 bytes is refused. | IX-08 | `groups.test.ts` |
| REQ-48 | Access | A wallet joins a group only with the signature of its current invite key, and only once. | IX-09 | `groups.test.ts` |
| REQ-49 | Access | Only the group's creator can replace the invite key. The old key stops working and members stay. | IX-10 | `groups.test.ts` |
| REQ-50 | Access | Only a member of a group can open a pool in it, and the pool records the group. | IX-01 | `groups.test.ts` |
| REQ-51 | Access | Only a member of the pool's group can deposit into it. | IX-02 | `groups.test.ts` |
| REQ-52 | Rule | Payouts and refunds do not depend on the group: a recipient need not be a member. | IX-03, IX-05 | `groups.test.ts` |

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

