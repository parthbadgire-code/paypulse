import { BN } from "@coral-xyz/anchor";
import { expect } from "chai";
import { chainTime, DAY } from "./support/clock";
import { accountExists, connection } from "./support/env";
import { eventsOf } from "./support/events";
import { expectError, expectFailureLog } from "./support/expect";
import {
  cancelPool,
  claimRefund,
  contribute,
  createPool,
  DEFAULT_TITLE,
  expireAtDeadline,
  fetchPool,
  openPool,
  openPoolWithDeposits,
  settlePool,
  statusOf,
} from "./support/pools";
import {
  createActor,
  sendStrayUsdc,
  tokenBalance,
  usdc,
} from "./support/tokens";

describe("UC-08 cancel_pool", () => {
  it("REQ-37: refuses cancellation by a wallet that is not the organizer", async () => {
    const pool = await openPool();
    const stranger = await createActor();

    await expectError(cancelPool(pool, stranger), "UnauthorizedOrganizer");

    expect(statusOf(await fetchPool(pool))).to.equal("funding");
  });

  it("REQ-37: refuses cancellation by the recipient", async () => {
    const pool = await openPool();

    await expectError(
      cancelPool(pool, pool.recipient),
      "UnauthorizedOrganizer",
    );

    expect(statusOf(await fetchPool(pool))).to.equal("funding");
  });

  it("REQ-38: marks an empty pool cancelled, closes its vault and returns the vault's deposit to the organizer", async () => {
    const pool = await openPool();
    const vaultDeposit = await connection.getBalance(pool.vault);
    const before = await connection.getBalance(pool.organizer.publicKey);

    const signature = await cancelPool(pool);

    expect(statusOf(await fetchPool(pool))).to.equal("cancelled");
    expect(await accountExists(pool.vault)).to.equal(false);
    expect(await connection.getBalance(pool.organizer.publicKey)).to.equal(
      before + vaultDeposit,
    );
    const [event] = await eventsOf(signature);
    expect(event.name).to.equal("poolCancelled");
  });

  it("REQ-38: cancels a pool that expired without any contribution", async () => {
    const pool = await openPool();
    await expireAtDeadline(pool);

    await cancelPool(pool);

    expect(statusOf(await fetchPool(pool))).to.equal("cancelled");
    expect(await accountExists(pool.vault)).to.equal(false);
  });

  it("REQ-42: burns USDC sent to the vault outside a deposit and closes it", async () => {
    const pool = await openPool();
    await sendStrayUsdc(pool.vault, usdc(1));
    const vaultDeposit = await connection.getBalance(pool.vault);
    const before = await connection.getBalance(pool.organizer.publicKey);

    await cancelPool(pool);

    expect(statusOf(await fetchPool(pool))).to.equal("cancelled");
    expect(await accountExists(pool.vault)).to.equal(false);
    expect(await tokenBalance(pool.organizer.usdcAccount)).to.equal(0);
    expect(await connection.getBalance(pool.organizer.publicKey)).to.equal(
      before + vaultDeposit,
    );
  });

  it("REQ-39: refuses to cancel a pool that holds contributions", async () => {
    const { pool } = await openPoolWithDeposits([usdc(100)]);

    await expectError(cancelPool(pool), "PoolHasContributions");

    expect(statusOf(await fetchPool(pool))).to.equal("funding");
  });

  it("REQ-39: refuses to cancel a settled pool", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await settlePool(pool);

    await expectError(cancelPool(pool), "PoolHasContributions");

    expect(statusOf(await fetchPool(pool))).to.equal("settled");
  });

  it("REQ-39: refuses to cancel an expired pool even after every deposit was refunded", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    await expireAtDeadline(pool);
    await claimRefund(pool, contributors[0].publicKey);

    await expectError(cancelPool(pool), "PoolHasContributions");

    expect(statusOf(await fetchPool(pool))).to.equal("expired");
  });

  describe("a cancelled pool", () => {
    it("REQ-40: cannot be reopened at the same address with another recipient", async () => {
      const poolId = new BN(7);
      const pool = await openPool({ poolId });
      const otherRecipient = await createActor();
      await cancelPool(pool);

      await expectFailureLog(
        createPool({
          organizer: pool.organizer,
          recipient: otherRecipient.publicKey,
          poolId,
          target: usdc(500),
          deadline: (await chainTime()) + DAY,
          title: DEFAULT_TITLE,
        }),
        "already in use",
      );

      const account = await fetchPool(pool);
      expect(statusOf(account)).to.equal("cancelled");
      expect(account.recipient.toBase58()).to.equal(
        pool.recipient.publicKey.toBase58(),
      );
    });

    it("REQ-40: takes no deposit", async () => {
      const pool = await openPool();
      const contributor = await createActor(usdc(100));
      await cancelPool(pool);

      await expectError(
        contribute(pool, contributor, usdc(100)),
        "PoolNotFunding",
      );
    });

    it("REQ-40: cannot be settled or expired", async () => {
      const pool = await openPool();
      await cancelPool(pool);

      await expectError(settlePool(pool), "PoolNotFunding");
      await expectError(expireAtDeadline(pool), "PoolNotFunding");
    });

    it("REQ-40: cannot be cancelled twice", async () => {
      const pool = await openPool();
      await cancelPool(pool);

      await expectError(cancelPool(pool), "PoolAlreadyCancelled");
    });
  });
});
