import { expect } from "chai";
import { travelTo } from "./support/clock";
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

  it("REQ-18: refuses to expire a fully funded pool after its deadline", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await travelTo(pool.deadline);

    await expectError(expirePool(pool), "TargetAlreadyReached");

    expect(statusOf(await fetchPool(pool))).to.equal("funding");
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
