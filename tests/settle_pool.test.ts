import { expect } from "chai";
import { travelTo } from "./support/clock";
import { accountExists, connection } from "./support/env";
import { expectError } from "./support/expect";
import {
  contribute,
  expireAtDeadline,
  fetchPool,
  openPool,
  openPoolWithDeposits,
  settlePool,
  statusOf,
} from "./support/pools";
import {
  createActor,
  createOtherToken,
  sendStrayUsdc,
  tokenBalance,
  usdc,
  usdcSupply,
} from "./support/tokens";

describe("UC-04 settle_pool", () => {
  it("REQ-11: refuses settlement by a wallet that is not the recipient", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    const stranger = await createActor();

    await expectError(settlePool(pool, stranger), "UnauthorizedRecipient");

    expect(await tokenBalance(stranger.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(500));
  });

  it("REQ-11: refuses settlement by the organizer", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);

    await expectError(
      settlePool(pool, pool.organizer),
      "UnauthorizedRecipient",
    );

    expect(await tokenBalance(pool.organizer.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(500));
  });

  it("REQ-12: pays the whole pool to the recipient", async () => {
    const { pool } = await openPoolWithDeposits([usdc(200), usdc(300)]);

    await settlePool(pool);

    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(usdc(500));
    expect(await accountExists(pool.vault)).to.equal(false);
  });

  it("REQ-13: marks the pool settled", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);

    await settlePool(pool);

    expect(statusOf(await fetchPool(pool))).to.equal("settled");
  });

  it("REQ-14: refuses to settle a pool below its target", async () => {
    const { pool } = await openPoolWithDeposits([usdc(400)]);

    await expectError(settlePool(pool), "TargetNotReached");

    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(400));
  });

  it("REQ-15: refuses to settle a pool twice and moves nothing", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await settlePool(pool);

    await expectError(settlePool(pool), "PoolNotFunding");

    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(usdc(500));
    expect(await accountExists(pool.vault)).to.equal(false);
  });

  it("REQ-15: refuses to settle an expired pool", async () => {
    const { pool } = await openPoolWithDeposits([usdc(300)]);
    await expireAtDeadline(pool);

    await expectError(settlePool(pool), "PoolNotFunding");

    expect(await tokenBalance(pool.vault)).to.equal(usdc(300));
  });

  it("settles a fully funded pool even after its deadline", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await travelTo(pool.deadline);

    await settlePool(pool);

    expect(statusOf(await fetchPool(pool))).to.equal("settled");
    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(usdc(500));
  });

  it("REQ-36: closes the emptied vault and returns its deposit to the organizer", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    const vaultDeposit = await connection.getBalance(pool.vault);
    const before = await connection.getBalance(pool.organizer.publicKey);

    await settlePool(pool);

    expect(await accountExists(pool.vault)).to.equal(false);
    expect(await connection.getBalance(pool.organizer.publicKey)).to.equal(
      before + vaultDeposit,
    );
  });

  it("REQ-42: pays only the target and burns USDC sent to the vault outside a deposit", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    await sendStrayUsdc(pool.vault, usdc(3));
    const vaultDeposit = await connection.getBalance(pool.vault);
    const before = await connection.getBalance(pool.organizer.publicKey);
    const supply = await usdcSupply();

    await settlePool(pool);

    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(usdc(500));
    expect(await tokenBalance(pool.organizer.usdcAccount)).to.equal(0);
    expect(await accountExists(pool.vault)).to.equal(false);
    expect(await connection.getBalance(pool.organizer.publicKey)).to.equal(
      before + vaultDeposit,
    );
    expect(supply - (await usdcSupply())).to.equal(BigInt(usdc(3)));
  });

  it("REQ-42: pays only the target to a wallet that is organizer, recipient and sole contributor", async () => {
    const everyone = await createActor(usdc(500));
    const pool = await openPool({ organizer: everyone, recipient: everyone });
    await contribute(pool, everyone, usdc(500));
    await sendStrayUsdc(pool.vault, usdc(3));

    await settlePool(pool);

    expect(await tokenBalance(everyone.usdcAccount)).to.equal(usdc(500));
    expect(await accountExists(pool.vault)).to.equal(false);
  });

  it("REQ-42: refuses a mint other than the pool's and moves nothing", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);
    const other = await createOtherToken(pool.recipient.publicKey);

    await expectError(
      settlePool(pool, pool.recipient, pool.organizer.publicKey, other.mint),
      "ConstraintAddress",
    );

    expect(await tokenBalance(pool.vault)).to.equal(usdc(500));
  });

  it("REQ-36: refuses to send the vault's deposit to a wallet other than the organizer", async () => {
    const { pool } = await openPoolWithDeposits([usdc(500)]);

    await expectError(
      settlePool(pool, pool.recipient, pool.recipient.publicKey),
      "ConstraintAddress",
    );

    expect(await tokenBalance(pool.vault)).to.equal(usdc(500));
  });
});
