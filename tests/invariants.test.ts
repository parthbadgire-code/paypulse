import { BN } from "@coral-xyz/anchor";
import { AccountLayout } from "@solana/spl-token";
import { expect } from "chai";
import { chainTime, HOUR, travelTo } from "./support/clock";
import { connection, program } from "./support/env";
import { expectError } from "./support/expect";
import { ensureMember, GroupFixture, openGroup } from "./support/groups";
import { Expected, Ledger, MIN_CONTRIBUTION, PoolModel } from "./support/model";
import {
  cancelPool,
  claimRefund,
  closeRecord,
  contribute,
  expirePool,
  openPool,
  PoolFixture,
  PoolStatus,
  settlePool,
  statusOf,
} from "./support/pools";
import { Random } from "./support/random";
import { Actor, createActors, sendStrayUsdc, usdc } from "./support/tokens";

const SEED = Number(process.env.FUZZ_SEED ?? Date.now() % 2 ** 32);
const STEPS = Number(process.env.FUZZ_STEPS ?? 200);

const MAX_POOLS = 12;
const MIN_FUNDING_POOLS = 2;
const MAX_TARGET = usdc(500);
const CONTRIBUTOR_BALANCE = usdc(100_000);

/**
 * The validator's clock keeps running between reading it and landing a
 * transaction. A pool this close to its deadline is left alone by the
 * time-dependent actions, because the expected outcome could go either way.
 */
const DEADLINE_MARGIN = 60;

interface Wallet {
  label: string;
  actor: Actor;
}

interface Pool {
  label: string;
  fixture: PoolFixture;
  model: PoolModel;
}

type Action =
  | { kind: "open"; target: number; deadline: number }
  | { kind: "contribute"; pool: Pool; contributor: Wallet; amount: number }
  | { kind: "settle"; pool: Pool; signer: Wallet }
  | { kind: "expire"; pool: Pool; caller: Wallet }
  | {
      kind: "refund";
      pool: Pool;
      caller: Wallet;
      recordOwner: Wallet;
      payTo: Wallet;
    }
  | { kind: "cancel"; pool: Pool; signer: Wallet }
  | { kind: "closeRecord"; pool: Pool; signer: Wallet; recordOwner: Wallet }
  | { kind: "stray"; pool: Pool; amount: number }
  | { kind: "travel"; to: number };

const address = (wallet: Wallet) => wallet.actor.publicKey.toBase58();

function describeAction(action: Action): string {
  switch (action.kind) {
    case "open":
      return `open a pool with target ${action.target}, deadline ${action.deadline}`;
    case "contribute":
      return `${action.contributor.label} contributes ${action.amount} to ${action.pool.label}`;
    case "settle":
      return `${action.signer.label} settles ${action.pool.label}`;
    case "expire":
      return `${action.caller.label} expires ${action.pool.label}`;
    case "refund":
      return `${action.caller.label} sends the refund of ${action.recordOwner.label} from ${action.pool.label} to ${action.payTo.label}`;
    case "cancel":
      return `${action.signer.label} cancels ${action.pool.label}`;
    case "closeRecord":
      return `${action.signer.label} closes the record of ${action.recordOwner.label} in ${action.pool.label}`;
    case "stray":
      return `${action.amount} is sent straight to the vault of ${action.pool.label}`;
    case "travel":
      return `clock moves to ${action.to}`;
  }
}

describe("Invariants under random action sequences", () => {
  const random = new Random(SEED);
  const ledger = new Ledger();
  const pools: Pool[] = [];
  const lastSeenStatus = new Map<string, PoolStatus>();
  const tally = { accepted: 0, refused: 0, organizerAttemptsRefused: 0 };

  let group: GroupFixture;
  let organizer: Wallet;
  let recipient: Wallet;
  let contributors: Wallet[];
  let wallets: Wallet[];

  before(async () => {
    const actors = await createActors([
      0,
      0,
      CONTRIBUTOR_BALANCE,
      CONTRIBUTOR_BALANCE,
      CONTRIBUTOR_BALANCE,
    ]);
    organizer = { label: "organizer", actor: actors[0] };
    recipient = { label: "recipient", actor: actors[1] };
    contributors = actors.slice(2).map((actor, index) => ({
      label: `contributor#${index + 1}`,
      actor,
    }));
    wallets = [organizer, recipient, ...contributors];
    group = await openGroup(organizer.actor);

    for (const contributor of contributors) {
      ledger.set(address(contributor), CONTRIBUTOR_BALANCE);
      await ensureMember(group, contributor.actor);
    }
  });

  it(`REQ-25, REQ-26, REQ-27 hold after each of ${STEPS} random actions (seed ${SEED})`, async () => {
    for (let step = 1; step <= STEPS; step++) {
      const now = await chainTime();
      const action = chooseAction(now);

      try {
        await perform(action, now);
        await assertInvariants();
      } catch (err) {
        (err as Error).message =
          `seed ${SEED}, step ${step} (${describeAction(action)}): ` +
          (err as Error).message;
        throw err;
      }
    }

    const count = (status: PoolStatus) =>
      pools.filter((pool) => pool.model.status === status).length;
    console.log(
      `      seed ${SEED}: ${tally.accepted} accepted, ${tally.refused} refused ` +
        `(${tally.organizerAttemptsRefused} by the organizer); pools: ` +
        `${count("settled")} settled, ${count("expired")} expired, ` +
        `${count("cancelled")} cancelled, ${count("funding")} funding`,
    );

    // The organizer must have tried, or REQ-27 was never put to the test.
    expect(tally.organizerAttemptsRefused).to.be.greaterThan(0);
  });

  function chooseAction(now: number): Action {
    const inStatus = (status: PoolStatus) =>
      pools.filter((pool) => pool.model.status === status);
    const funding = inStatus("funding");
    const openAction = (): Action => ({
      kind: "open",
      target: random.int(1, MAX_TARGET),
      deadline: now + random.int(1, 12) * HOUR,
    });

    if (funding.length < MIN_FUNDING_POOLS && pools.length < MAX_POOLS) {
      return openAction();
    }

    // Pools far enough from their next time boundary for the outcome to be
    // certain: the deadline, and for a full pool the end of the grace period.
    const nearBoundary = (boundary: number) =>
      now < boundary && now >= boundary - DEADLINE_MARGIN;
    const timeSafe = pools.filter(
      ({ model }) =>
        model.status !== "funding" ||
        !(
          nearBoundary(model.deadline) ||
          (model.remaining === 0 && nearBoundary(model.graceEnd))
        ),
    );
    const open = timeSafe.filter(
      ({ model }) => model.status === "funding" && now < model.deadline,
    );
    const overdue = funding.filter(
      ({ model }) =>
        now >= model.deadline && (model.remaining > 0 || now >= model.graceEnd),
    );
    const upcomingDeadlines = funding
      .map((pool) => pool.model.deadline)
      .filter((deadline) => deadline > now);
    const upcomingGraceEnds = funding
      .filter(({ model }) => model.remaining === 0 && model.graceEnd > now)
      .map((pool) => pool.model.graceEnd);

    // Mostly aim at pools where the action can succeed, sometimes at any pool.
    const aimAt = (likely: Pool[], any: Pool[]) =>
      likely.length > 0 && random.chance(0.75)
        ? random.pick(likely)
        : random.pick(any);

    const kind = random.weighted<Action["kind"]>([
      [timeSafe.length > 0 ? 45 : 0, "contribute"],
      [15, "settle"],
      [timeSafe.length > 0 ? 12 : 0, "expire"],
      [18, "refund"],
      [6, "cancel"],
      [8, "closeRecord"],
      [pools.some(({ model }) => model.vaultOpen) ? 5 : 0, "stray"],
      [
        upcomingDeadlines.length + upcomingGraceEnds.length > 0 ? 3 : 0,
        "travel",
      ],
      [pools.length < MAX_POOLS ? 7 : 0, "open"],
    ]);

    switch (kind) {
      case "open":
        return openAction();
      case "travel":
        // Usually on to the next deadline, sometimes past a full pool's grace period.
        return {
          kind,
          to:
            upcomingDeadlines.length > 0 &&
            (upcomingGraceEnds.length === 0 || random.chance(0.8))
              ? Math.min(...upcomingDeadlines)
              : Math.min(...upcomingGraceEnds),
        };
      case "contribute": {
        const pool = aimAt(open, timeSafe);
        return {
          kind,
          pool,
          contributor: random.pick(contributors),
          amount: chooseAmount(pool.model),
        };
      }
      case "settle":
        return {
          kind,
          pool: aimAt(funding, pools),
          signer: random.weighted([
            [5, recipient],
            [3, organizer],
            [2, random.pick(contributors)],
          ]),
        };
      case "expire":
        return {
          kind,
          pool: aimAt(overdue, timeSafe),
          caller: random.pick(wallets),
        };
      case "refund": {
        const caller = random.pick(wallets);
        const recordOwner = random.pick(contributors);
        return {
          kind,
          pool: aimAt(inStatus("expired"), pools),
          caller,
          recordOwner,
          // Usually the depositor, sometimes the sender trying to take it.
          payTo: random.chance(0.7) ? recordOwner : caller,
        };
      }
      case "cancel":
        return {
          kind,
          pool: aimAt(
            pools.filter(
              ({ model }) =>
                model.status !== "cancelled" && model.contributed === 0,
            ),
            pools,
          ),
          signer: random.weighted([
            [6, organizer],
            [2, recipient],
            [2, random.pick(contributors)],
          ]),
        };
      case "closeRecord": {
        const signer = random.pick(wallets);
        return {
          kind,
          pool: aimAt(inStatus("settled"), pools),
          signer,
          // Usually their own, sometimes somebody else's.
          recordOwner: random.chance(0.7) ? signer : random.pick(contributors),
        };
      }
      case "stray":
        return {
          kind,
          pool: random.pick(pools.filter(({ model }) => model.vaultOpen)),
          amount: random.int(1, usdc(2)),
        };
    }
  }

  /** Mixes valid amounts with the boundary and invalid ones. */
  function chooseAmount(model: PoolModel): number {
    const { remaining, target } = model;
    if (remaining === 0) return random.pick([0, 1, target]);

    return random.weighted([
      [1, 0],
      [4, remaining],
      [2, remaining + 1],
      [2, random.int(1, MIN_CONTRIBUTION - 1)],
      [11, random.int(1, remaining)],
      [2, random.int(1, target)],
    ]);
  }

  async function perform(action: Action, now: number): Promise<void> {
    switch (action.kind) {
      case "open": {
        const fixture = await openPool({
          group,
          organizer: organizer.actor,
          recipient: recipient.actor,
          poolId: new BN(pools.length + 1),
          target: action.target,
          deadline: action.deadline,
        });
        pools.push({
          label: `pool#${pools.length + 1}`,
          fixture,
          model: new PoolModel(
            action.target,
            action.deadline,
            address(organizer),
            address(recipient),
            ledger,
          ),
        });
        return;
      }
      case "travel":
        return travelTo(action.to);
      case "contribute": {
        const { pool, contributor, amount } = action;
        return checkOutcome(
          pool.model.contribute(address(contributor), amount, now),
          contribute(pool.fixture, contributor.actor, amount),
          contributor,
        );
      }
      case "settle":
        return checkOutcome(
          action.pool.model.settle(address(action.signer)),
          settlePool(action.pool.fixture, action.signer.actor),
          action.signer,
        );
      case "expire":
        return checkOutcome(
          action.pool.model.expire(now),
          expirePool(action.pool.fixture, action.caller.actor.keypair),
          action.caller,
        );
      case "refund":
        return checkOutcome(
          action.pool.model.refund(
            address(action.recordOwner),
            address(action.payTo),
          ),
          claimRefund(action.pool.fixture, action.recordOwner.actor.publicKey, {
            caller: action.caller.actor.keypair,
            payTo: action.payTo.actor.publicKey,
          }),
          action.caller,
        );
      case "cancel":
        return checkOutcome(
          action.pool.model.cancel(address(action.signer)),
          cancelPool(action.pool.fixture, action.signer.actor),
          action.signer,
        );
      case "closeRecord":
        return checkOutcome(
          action.pool.model.closeRecord(
            address(action.recordOwner),
            address(action.signer),
          ),
          closeRecord(
            action.pool.fixture,
            action.signer.actor,
            action.recordOwner.actor.publicKey,
          ),
          action.signer,
        );
      case "stray":
        await sendStrayUsdc(action.pool.fixture.vault, action.amount);
        action.pool.model.receiveStray(action.amount);
        return;
    }
  }

  /** Checks the program agreed with the model about one transaction. */
  async function checkOutcome(
    expected: Expected,
    tx: Promise<string>,
    signer: Wallet,
  ): Promise<void> {
    if (expected === null) {
      await tx;
      tally.accepted++;
      return;
    }

    await expectError(tx, expected);
    tally.refused++;
    if (signer === organizer) tally.organizerAttemptsRefused++;
  }

  async function assertInvariants(): Promise<void> {
    const keys = [
      ...pools.flatMap(({ fixture }) => [fixture.address, fixture.vault]),
      ...wallets.map((wallet) => wallet.actor.usdcAccount),
    ];
    const accounts = await connection.getMultipleAccountsInfo(keys);
    // A closed token account holds nothing.
    const tokenAmount = (index: number) => {
      const account = accounts[index];
      return account ? Number(AccountLayout.decode(account.data).amount) : 0;
    };

    pools.forEach(({ label, model }, index) => {
      // REQ-36, REQ-38, REQ-42: a vault exists only while the pool can
      // still owe money, whatever else was sent to it.
      expect(
        accounts[index * 2 + 1] !== null,
        `${label} vault exists`,
      ).to.equal(model.vaultOpen);
      const pool = program.coder.accounts.decode(
        "pool",
        accounts[index * 2]!.data,
      );
      const status = statusOf(pool);
      const held = tokenAmount(index * 2 + 1);

      // REQ-25: custody equals recorded contributions minus payouts. The
      // vault holds that, plus whatever was sent to it outside a deposit.
      const contributed = pool.totalContributed.toNumber();
      const refunded = pool.totalRefunded.toNumber();
      const settled = status === "settled" ? contributed : 0;
      expect(
        held - model.stray,
        `${label} custody vs on-chain records`,
      ).to.equal(contributed - refunded - settled);
      expect(held, `${label} vault vs model`).to.equal(model.vaultBalance);
      expect(contributed, `${label} total contributed`).to.equal(
        model.contributed,
      );

      // REQ-26: a finished pool never changes state again. The one move
      // left is cancelling an expired pool that nobody ever paid into.
      const previous = lastSeenStatus.get(label);
      const cancelledWhileEmpty =
        previous === "expired" && status === "cancelled" && contributed === 0;
      if (previous && previous !== "funding" && !cancelledWhileEmpty) {
        expect(status, `${label} left a final state`).to.equal(previous);
      }
      expect(status, `${label} status`).to.equal(model.status);
      lastSeenStatus.set(label, status);
    });

    // REQ-27: wallets only ever receive what they are entitled to, so the
    // organizer, who is neither recipient nor contributor here, holds nothing.
    wallets.forEach((wallet, index) => {
      expect(tokenAmount(pools.length * 2 + index), wallet.label).to.equal(
        ledger.balanceOf(address(wallet)),
      );
    });
    expect(ledger.balanceOf(address(organizer))).to.equal(0);
  }
});
