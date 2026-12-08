import { PublicKey } from "@solana/web3.js";
import { expect } from "chai";
import { travelTo } from "./support/clock";
import { expectError } from "./support/expect";
import {
  expireAtDeadline,
  fetchPool,
  openPoolWithDeposits,
  settlePool,
  statusOf,
} from "./support/pools";
import {
  createActor,
  createUsdcMint,
  tokenBalance,
  usdc,
} from "./support/tokens";

describe("UC-04 settle_pool", () => {
  let mint: PublicKey;

  before(async () => {
    mint = await createUsdcMint();
  });

  it("REQ-11: refuses settlement by a wallet that is not the recipient", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(500)]);
    const stranger = await createActor(mint);

    await expectError(settlePool(pool, stranger), "UnauthorizedRecipient");

    expect(await tokenBalance(stranger.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(500));
  });

  it("REQ-11: refuses settlement by the organizer", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(500)]);

    await expectError(
      settlePool(pool, pool.organizer),
      "UnauthorizedRecipient",
    );

    expect(await tokenBalance(pool.organizer.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(500));
  });

  it("REQ-12: pays the whole pool to the recipient", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(200), usdc(300)]);

    await settlePool(pool);

    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(usdc(500));
    expect(await tokenBalance(pool.vault)).to.equal(0);
  });

  it("REQ-13: marks the pool settled", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(500)]);

    await settlePool(pool);

    expect(statusOf(await fetchPool(pool))).to.equal("settled");
  });

  it("REQ-14: refuses to settle a pool below its target", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(400)]);

    await expectError(settlePool(pool), "TargetNotReached");

    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(400));
  });

  it("REQ-15: refuses to settle a pool twice and moves nothing", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(500)]);
    await settlePool(pool);

    await expectError(settlePool(pool), "PoolNotFunding");

    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(usdc(500));
    expect(await tokenBalance(pool.vault)).to.equal(0);
  });

  it("REQ-15: refuses to settle an expired pool", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(300)]);
    await expireAtDeadline(pool);

    await expectError(settlePool(pool), "PoolNotFunding");

    expect(await tokenBalance(pool.vault)).to.equal(usdc(300));
  });

  it("settles a fully funded pool even after its deadline", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(500)]);
    await travelTo(pool.deadline);

    await settlePool(pool);

    expect(statusOf(await fetchPool(pool))).to.equal("settled");
    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(usdc(500));
  });
});
