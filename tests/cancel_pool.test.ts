import { expect } from "chai";
import { accountExists, connection } from "./support/env";
import { eventsOf } from "./support/events";
import { expectError } from "./support/expect";
import {
  cancelPool,
  claimRefund,
  expireAtDeadline,
  openPool,
  openPoolWithDeposits,
  settlePool,
} from "./support/pools";
import { createActor, usdc } from "./support/tokens";

/** Upper bound on the fee of the organizer's own cancel transaction. */
const FEE_ALLOWANCE = 10_000;

describe("UC-08 cancel_pool", () => {
  it("REQ-37: refuses cancellation by a wallet that is not the organizer", async () => {
    const pool = await openPool();
    const stranger = await createActor();

    await expectError(cancelPool(pool, stranger), "UnauthorizedOrganizer");

    expect(await accountExists(pool.address)).to.equal(true);
  });

  it("REQ-37: refuses cancellation by the recipient", async () => {
    const pool = await openPool();

    await expectError(
      cancelPool(pool, pool.recipient),
      "UnauthorizedOrganizer",
    );

    expect(await accountExists(pool.address)).to.equal(true);
  });

  it("REQ-38: removes an empty pool and its vault and returns their deposits to the organizer", async () => {
    const pool = await openPool();
    const deposits =
      (await connection.getBalance(pool.address)) +
      (await connection.getBalance(pool.vault));
    const before = await connection.getBalance(pool.organizer.publicKey);

    const signature = await cancelPool(pool);

    expect(await accountExists(pool.address)).to.equal(false);
    expect(await accountExists(pool.vault)).to.equal(false);
    const returned =
      (await connection.getBalance(pool.organizer.publicKey)) - before;
    expect(returned).to.be.closeTo(deposits, FEE_ALLOWANCE);
    const [event] = await eventsOf(signature);
    expect(event.name).to.equal("poolCancelled");
  });

  it("REQ-38: removes a pool that expired without any contribution", async () => {
    const pool = await openPool();
    await expireAtDeadline(pool);

    await cancelPool(pool);

    expect(await accountExists(pool.address)).to.equal(false);
    expect(await accountExists(pool.vault)).to.equal(false);
  });

  it("REQ-39: refuses to cancel a pool that holds contributions", async () => {
    const { pool } = await openPoolWithDeposits([usdc(100)]);

    await expectError(cancelPool(pool), "PoolHasContributions");

    expect(await accountExists(pool.address)).to.equal(true);
  });

  it("REQ-39: refuses to cancel a settled pool", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await settlePool(pool);

    await expectError(cancelPool(pool), "PoolHasContributions");

    expect(await accountExists(pool.address)).to.equal(true);
  });

  it("REQ-39: refuses to cancel an expired pool even after every deposit was refunded", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    await expireAtDeadline(pool);
    await claimRefund(pool, contributors[0].publicKey);

    await expectError(cancelPool(pool), "PoolHasContributions");

    expect(await accountExists(pool.address)).to.equal(true);
  });
});
