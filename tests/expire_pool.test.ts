import { expect } from "chai";
import { GRACE_PERIOD, HOUR, travelTo } from "./support/clock";
import { expectError } from "./support/expect";
import {
  expireAtDeadline,
  expirePool,
  fetchPool,
  openPoolWithDeposits,
  settlePool,
  statusOf,
} from "./support/pools";
import { createActor, usdc } from "./support/tokens";

describe("UC-05 expire_pool", () => {
  it("REQ-16: lets any signer expire an underfunded pool at its deadline", async () => {
    const { pool } = await openPoolWithDeposits([usdc(300)]);
    const stranger = await createActor();
    await travelTo(pool.deadline);

    await expirePool(pool, stranger.keypair);

    expect(statusOf(await fetchPool(pool))).to.equal("expired");
  });

  it("REQ-16: expires a pool that received no contributions", async () => {
    const { pool } = await openPoolWithDeposits([]);
    await travelTo(pool.deadline);

    await expirePool(pool);

    expect(statusOf(await fetchPool(pool))).to.equal("expired");
  });

  it("REQ-17: refuses to expire a pool before its deadline", async () => {
    const { pool } = await openPoolWithDeposits([usdc(300)]);

    await expectError(expirePool(pool), "DeadlineNotReached");

    expect(statusOf(await fetchPool(pool))).to.equal("funding");
  });

  it("REQ-18: refuses to expire a fully funded pool at its deadline", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await travelTo(pool.deadline);

    await expectError(expirePool(pool), "GracePeriodNotOver");

    expect(statusOf(await fetchPool(pool))).to.equal("funding");
  });

  it("REQ-18: refuses to expire a fully funded pool just before the grace period ends", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await travelTo(pool.deadline + GRACE_PERIOD - HOUR);

    await expectError(expirePool(pool), "GracePeriodNotOver");

    expect(statusOf(await fetchPool(pool))).to.equal("funding");
  });

  it("REQ-34: lets any signer expire an uncollected full pool once the grace period ends", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    const stranger = await createActor();
    await travelTo(pool.deadline + GRACE_PERIOD);

    await expirePool(pool, stranger.keypair);

    expect(statusOf(await fetchPool(pool))).to.equal("expired");
  });

  it("REQ-34: still lets the recipient collect a full pool nobody expired after the grace period", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await travelTo(pool.deadline + GRACE_PERIOD);

    await settlePool(pool);

    expect(statusOf(await fetchPool(pool))).to.equal("settled");
  });

  it("REQ-19: refuses to expire a settled pool", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await settlePool(pool);
    await travelTo(pool.deadline);

    await expectError(expirePool(pool), "PoolNotFunding");

    expect(statusOf(await fetchPool(pool))).to.equal("settled");
  });

  it("REQ-19: refuses to expire a pool twice", async () => {
    const { pool } = await openPoolWithDeposits([usdc(300)]);
    await expireAtDeadline(pool);

    await expectError(expirePool(pool), "PoolNotFunding");
  });
});
