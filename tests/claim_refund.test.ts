import { PublicKey } from "@solana/web3.js";
import { expect } from "chai";
import { expectError } from "./support/expect";
import {
  claimRefund,
  expireAtDeadline,
  fetchContributionRecord,
  fetchPool,
  openPoolWithDeposits,
  settlePool,
} from "./support/pools";
import {
  createActor,
  createUsdcMint,
  tokenBalance,
  usdc,
} from "./support/tokens";

describe("UC-06 claim_refund", () => {
  let mint: PublicKey;

  before(async () => {
    mint = await createUsdcMint();
  });

  it("REQ-20: refuses a refund claimed for another wallet's contribution", async () => {
    const { pool, contributors } = await openPoolWithDeposits(mint, [
      usdc(100),
    ]);
    const [alice] = contributors;
    const bob = await createActor(mint);
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, bob, alice.publicKey),
      "UnauthorizedContributor",
    );

    expect(await tokenBalance(bob.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-20: refuses the organizer claiming a contributor's refund", async () => {
    const { pool, contributors } = await openPoolWithDeposits(mint, [
      usdc(100),
    ]);
    const [alice] = contributors;
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, pool.organizer, alice.publicKey),
      "UnauthorizedContributor",
    );

    expect(await tokenBalance(pool.organizer.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-21: returns the contributor's recorded deposit from pool custody", async () => {
    const { pool, contributors } = await openPoolWithDeposits(mint, [
      usdc(100),
      usdc(200),
    ]);
    const [alice] = contributors;
    await expireAtDeadline(pool);

    await claimRefund(pool, alice);

    expect(await tokenBalance(alice.usdcAccount)).to.equal(usdc(100));
    expect(await tokenBalance(pool.vault)).to.equal(usdc(200));
    const account = await fetchPool(pool);
    expect(account.totalRefunded.toNumber()).to.equal(usdc(100));
  });

  it("REQ-22: marks the contribution refunded", async () => {
    const { pool, contributors } = await openPoolWithDeposits(mint, [
      usdc(100),
    ]);
    const [alice] = contributors;
    await expireAtDeadline(pool);

    await claimRefund(pool, alice);

    const record = await fetchContributionRecord(pool, alice.publicKey);
    expect(record.refunded).to.equal(true);
  });

  it("REQ-23: refuses a refund from a pool that is still funding", async () => {
    const { pool, contributors } = await openPoolWithDeposits(mint, [
      usdc(100),
    ]);
    const [alice] = contributors;

    await expectError(claimRefund(pool, alice), "PoolNotExpired");

    expect(await tokenBalance(alice.usdcAccount)).to.equal(0);
  });

  it("REQ-23: refuses a refund from a settled pool", async () => {
    const { pool, contributors } = await openPoolWithDeposits(mint, [
      usdc(100),
      usdc(400),
    ]);
    const [alice] = contributors;
    await settlePool(pool);

    await expectError(claimRefund(pool, alice), "PoolNotExpired");

    expect(await tokenBalance(alice.usdcAccount)).to.equal(0);
  });

  it("REQ-24: refuses a second refund and moves nothing", async () => {
    const { pool, contributors } = await openPoolWithDeposits(mint, [
      usdc(100),
      usdc(200),
    ]);
    const [alice] = contributors;
    await expireAtDeadline(pool);
    await claimRefund(pool, alice);

    await expectError(claimRefund(pool, alice), "NothingToRefund");

    expect(await tokenBalance(alice.usdcAccount)).to.equal(usdc(100));
    expect(await tokenBalance(pool.vault)).to.equal(usdc(200));
  });

  it("REQ-24: refuses a refund to a wallet that never contributed", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(100)]);
    const bystander = await createActor(mint);
    await expireAtDeadline(pool);

    await expectError(claimRefund(pool, bystander), "AccountNotInitialized");

    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("lets every contributor reclaim their deposit, emptying the vault", async () => {
    const deposits = [usdc(50), usdc(120), usdc(30)];
    const { pool, contributors } = await openPoolWithDeposits(mint, deposits);
    await expireAtDeadline(pool);

    for (const contributor of contributors) {
      await claimRefund(pool, contributor);
    }

    for (const [index, contributor] of contributors.entries()) {
      expect(await tokenBalance(contributor.usdcAccount)).to.equal(
        deposits[index],
      );
    }
    expect(await tokenBalance(pool.vault)).to.equal(0);
    const account = await fetchPool(pool);
    expect(account.totalRefunded.toNumber()).to.equal(usdc(200));
  });
});
