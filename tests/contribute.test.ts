import { expect } from "chai";
import { travelTo } from "./support/clock";
import { eventsOf } from "./support/events";
import { expectError } from "./support/expect";
import {
  contribute,
  expireAtDeadline,
  fetchContributionRecord,
  fetchPool,
  openPool,
  openPoolWithDeposits,
  settlePool,
  statusOf,
} from "./support/pools";
import {
  createActor,
  createOtherToken,
  tokenBalance,
  usdc,
} from "./support/tokens";

describe("UC-03 contribute", () => {
  it("REQ-04: moves the deposit from the contributor into pool custody", async () => {
    const pool = await openPool();
    const contributor = await createActor(usdc(200));

    await contribute(pool, contributor, usdc(100));

    expect(await tokenBalance(contributor.usdcAccount)).to.equal(usdc(100));
    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-05: adds the deposit to the pool's total", async () => {
    const { pool } = await openPoolWithDeposits([usdc(150)]);
    const contributor = await createActor(usdc(50));

    await contribute(pool, contributor, usdc(50));

    const account = await fetchPool(pool);
    expect(account.totalContributed.toNumber()).to.equal(usdc(200));
  });

  it("REQ-06: adds the deposit to the contributor's recorded contribution", async () => {
    const pool = await openPool();
    const contributor = await createActor(usdc(100));
    await contribute(pool, contributor, usdc(40));

    await contribute(pool, contributor, usdc(60));

    const record = await fetchContributionRecord(pool, contributor.publicKey);
    expect(record.amount.toNumber()).to.equal(usdc(100));
    expect(record.refunded).to.equal(false);
    expect(record.pool.toBase58()).to.equal(pool.address.toBase58());
    expect(record.contributor.toBase58()).to.equal(
      contributor.publicKey.toBase58(),
    );
  });

  it("REQ-07: refuses a deposit of zero and moves nothing", async () => {
    const pool = await openPool();
    const contributor = await createActor(usdc(200));

    await expectError(
      contribute(pool, contributor, 0),
      "ZeroContributionAmount",
    );

    expect(await tokenBalance(contributor.usdcAccount)).to.equal(usdc(200));
    expect(await tokenBalance(pool.vault)).to.equal(0);
  });

  it("REQ-08: refuses a deposit into a settled pool", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await settlePool(pool);
    const contributor = await createActor(usdc(50));

    await expectError(
      contribute(pool, contributor, usdc(50)),
      "PoolNotFunding",
    );
  });

  it("REQ-08: refuses a deposit into an expired pool", async () => {
    const { pool } = await openPoolWithDeposits([usdc(300)]);
    await expireAtDeadline(pool);
    const contributor = await createActor(usdc(50));

    await expectError(
      contribute(pool, contributor, usdc(50)),
      "PoolNotFunding",
    );
  });

  it("REQ-09: refuses a deposit once the deadline has arrived", async () => {
    const pool = await openPool();
    const contributor = await createActor(usdc(50));
    await travelTo(pool.deadline);

    await expectError(
      contribute(pool, contributor, usdc(50)),
      "PoolDeadlinePassed",
    );

    expect(statusOf(await fetchPool(pool))).to.equal("funding");
    expect(await tokenBalance(pool.vault)).to.equal(0);
  });

  it("REQ-10: refuses a deposit larger than the amount still needed", async () => {
    const { pool } = await openPoolWithDeposits([usdc(450)]);
    const contributor = await createActor(usdc(60));

    await expectError(
      contribute(pool, contributor, usdc(60)),
      "ContributionExceedsTarget",
    );

    expect(await tokenBalance(pool.vault)).to.equal(usdc(450));
  });

  it("REQ-10: accepts a deposit of exactly the amount still needed", async () => {
    const { pool } = await openPoolWithDeposits([usdc(450)]);
    const contributor = await createActor(usdc(60));

    await contribute(pool, contributor, usdc(50));

    const account = await fetchPool(pool);
    expect(account.totalContributed.toNumber()).to.equal(usdc(500));
    expect(await tokenBalance(pool.vault)).to.equal(usdc(500));
  });

  it("REQ-31: refuses a deposit below 1 USDC that does not complete the pool", async () => {
    const pool = await openPool();
    const contributor = await createActor(usdc(10));

    await expectError(
      contribute(pool, contributor, usdc(1) - 1),
      "ContributionBelowMinimum",
    );

    expect(await tokenBalance(pool.vault)).to.equal(0);
  });

  it("REQ-31: accepts a deposit of exactly 1 USDC", async () => {
    const pool = await openPool();
    const contributor = await createActor(usdc(10));

    await contribute(pool, contributor, usdc(1));

    expect(await tokenBalance(pool.vault)).to.equal(usdc(1));
  });

  it("REQ-31: accepts a deposit below 1 USDC when it is exactly what is still needed", async () => {
    const { pool } = await openPoolWithDeposits([usdc(499.5)]);
    const contributor = await createActor(usdc(10));

    await contribute(pool, contributor, usdc(0.5));

    const account = await fetchPool(pool);
    expect(account.totalContributed.toNumber()).to.equal(usdc(500));
  });

  it("REQ-32: publishes the contributor's note with the deposit", async () => {
    const pool = await openPool();
    const contributor = await createActor(usdc(100));

    const signature = await contribute(
      pool,
      contributor,
      usdc(100),
      contributor.usdcAccount,
      "For the first two nights",
    );

    const [event] = await eventsOf(signature);
    expect(event.name).to.equal("contributionMade");
    expect(event.data.note).to.equal("For the first two nights");
  });

  it("REQ-32: accepts a deposit without a note", async () => {
    const pool = await openPool();
    const contributor = await createActor(usdc(100));

    const signature = await contribute(pool, contributor, usdc(100));

    const [event] = await eventsOf(signature);
    expect(event.data.note).to.equal("");
  });

  it("REQ-33: refuses a note longer than 80 bytes and moves nothing", async () => {
    const pool = await openPool();
    const contributor = await createActor(usdc(100));

    await expectError(
      contribute(
        pool,
        contributor,
        usdc(100),
        contributor.usdcAccount,
        "x".repeat(81),
      ),
      "NoteTooLong",
    );

    expect(await tokenBalance(pool.vault)).to.equal(0);
  });

  it("refuses a deposit from an account of another token", async () => {
    const pool = await openPool();
    const contributor = await createActor();
    const other = await createOtherToken(contributor.publicKey, usdc(100));

    await expectError(
      contribute(pool, contributor, usdc(100), other.account),
      "ConstraintTokenMint",
    );
  });
});
