import { expect } from "chai";
import { accountExists, connection } from "./support/env";
import { expectError } from "./support/expect";
import { findContributionRecord } from "./support/pda";
import {
  closeRecord,
  contribute,
  expireAtDeadline,
  fetchPool,
  openPool,
  openPoolWithDeposits,
  settlePool,
  statusOf,
} from "./support/pools";
import { createActor, tokenBalance, usdc } from "./support/tokens";

describe("UC-09 close_record", () => {
  it("REQ-43: returns the record's deposit to a contributor of a paid-out pool", async () => {
    const { pool, contributors } = await openPoolWithDeposits([
      usdc(200),
      usdc(300),
    ]);
    const [alice, bob] = contributors;
    const record = findContributionRecord(pool.address, alice.publicKey);
    await settlePool(pool);
    const recordDeposit = await connection.getBalance(record);
    const before = await connection.getBalance(alice.publicKey);

    await closeRecord(pool, alice);

    expect(await accountExists(record)).to.equal(false);
    expect(await connection.getBalance(alice.publicKey)).to.equal(
      before + recordDeposit,
    );
    expect(
      await accountExists(findContributionRecord(pool.address, bob.publicKey)),
    ).to.equal(true);
  });

  it("REQ-43: moves no USDC and leaves the pool as it was", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(500)]);
    const [alice] = contributors;
    await settlePool(pool);

    await closeRecord(pool, alice);

    expect(await tokenBalance(alice.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(usdc(500));
    const account = await fetchPool(pool);
    expect(statusOf(account)).to.equal("settled");
    expect(account.totalContributed.toNumber()).to.equal(usdc(500));
    expect(account.totalRefunded.toNumber()).to.equal(0);
  });

  it("REQ-44: refuses to close another contributor's record", async () => {
    const { pool, contributors } = await openPoolWithDeposits([
      usdc(200),
      usdc(300),
    ]);
    const [alice, bob] = contributors;
    await settlePool(pool);

    await expectError(
      closeRecord(pool, bob, alice.publicKey),
      "ContributorMismatch",
    );

    expect(
      await accountExists(
        findContributionRecord(pool.address, alice.publicKey),
      ),
    ).to.equal(true);
  });

  it("REQ-44: refuses a record from a pool that has not paid out, passed with one that has", async () => {
    const organizer = await createActor();
    const alice = await createActor(usdc(600));
    const paidOut = await openPool({ organizer });
    const open = await openPool({ organizer, poolId: paidOut.poolId.addn(1) });
    await contribute(paidOut, alice, usdc(500));
    await contribute(open, alice, usdc(100));
    await settlePool(paidOut);
    const openRecord = findContributionRecord(open.address, alice.publicKey);

    await expectError(
      closeRecord(paidOut, alice, alice.publicKey, openRecord),
      "ConstraintSeeds",
    );

    expect(await accountExists(openRecord)).to.equal(true);
  });

  it("REQ-44: refuses while the pool is still funding", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);

    await expectError(closeRecord(pool, contributors[0]), "PoolNotSettled");
  });

  it("REQ-44: refuses in an expired pool, where the record is what a refund pays out", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    await expireAtDeadline(pool);

    await expectError(closeRecord(pool, alice), "PoolNotSettled");

    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-44: refuses a second close", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(500)]);
    const [alice] = contributors;
    await settlePool(pool);
    await closeRecord(pool, alice);

    await expectError(closeRecord(pool, alice), "AccountNotInitialized");
  });
});
