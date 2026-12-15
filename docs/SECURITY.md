# PayPulse security model

What the program guarantees, why it is built the way it is, and what it does
not protect against. The rules themselves are in
[SPECIFICATION.md](SPECIFICATION.md).

## Guarantees

- **Conservation of funds.** A vault holds exactly what was contributed, minus
  what was refunded, minus what was settled. Anything else sent to it is
  never paid out and is burned when the vault closes.
- **One-way lifecycle.** A pool leaves `Funding` once, for `Settled`,
  `Expired` or `Cancelled`, and never returns. A pool can be cancelled only
  while it has never held a contribution.
- **Terms are final.** A pool's recipient, target, deadline and title cannot
  be changed, and its address cannot be reused. Not even cancelling frees it,
  so a link that was checked once always leads to the same terms.
- **Members only.** A pool can be opened in a group, and paid into, only by a
  wallet with a membership in that group. A membership can be made only with
  the signature of the group's current invite key.
- **The group has no say over money.** Settling, expiring, refunding and
  cancelling never look at the group, so nothing that happens to a group can
  hold up a payout or a refund.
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

## Design decisions

| Decision | Reason |
|---|---|
| A fully funded pool can be expired only 7 days after its deadline. | At the deadline nobody can expire a successful pool and take the settlement away from the recipient. But a recipient who lost their key, or was entered wrongly, no longer locks the money for good. |
| An invite is a key that signs, not a password that is sent. | Everything sent to the program is public. A password would let anyone who watched the first person join do the same; a signature is good for one transaction. |
| The invite sits after the `#` in the link. | Browsers do not send that part to the server, so the site hosting the app never receives it. |
| The creator can replace the invite but not remove members. | Replacing handles a link that got out. Removing members would give the creator power over other people's standing in the group, and would need rules for pools already running. |
| The recipient does not have to be a member. | A landlord or a venue should not have to join a group of friends to be paid. |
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

## Known limitations

- **Groups are not private.** They decide who can pay in, not who can look.
  Names, members, pools and payments can be read by anyone on chain.
- **A leaked invite lets people in.** Whoever has the link can join until the
  creator replaces it. They could then open pools in the group or pay into
  them, but not move anyone's money. Check a pool's recipient before paying,
  even inside a group.
- **Members cannot leave or be removed**, and the rent of a group (about
  0.0019 SOL) and of a membership (about 0.0014 SOL) is not returned.
- **The invite is stored in the browser.** A member on a new device has to open
  the link again before they can share it. If the creator loses it, they
  replace it.
- **An absent recipient delays refunds.** A full pool that is never collected
  can only be refunded 7 days after its deadline. The recipient cannot be
  changed after the pool is created.
- **Direct transfers are lost.** Tokens sent straight to a vault, outside
  `contribute`, are not recorded, cannot be withdrawn, and are burned when the
  vault closes. A burn cannot be undone, not even by upgrading the program.
- **Circle can freeze a vault.** USDC has a freeze authority. A frozen vault
  can neither pay out nor refund until it is unfrozen.
- **The pool's own rent is not returned.** The pool account is never closed,
  so about 0.0026 SOL per pool is spent. A contributor's record in a paid-out
  pool keeps its rent (about 0.0015 SOL) until they close it themselves.
- **The program can be upgraded.** Whoever holds the program's upgrade
  authority can replace its code, and with it every rule above. On devnet
  that is the team's deploy wallet,
  `D9fczUrphgPgJckAAVz7cgWBNmLgvUj364nS8tCK9SAJ`. Before the program holds real money the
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

