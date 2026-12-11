import { closeAccount } from "@solana/spl-token";
import { expect } from "chai";
import { accountExists, connection, payer } from "./support/env";
import { expectError } from "./support/expect";
import { findContributionRecord } from "./support/pda";
import {
  claimRefund,
  expireAtDeadline,
  fetchPool,
  openPoolWithDeposits,
  settlePool,
} from "./support/pools";
import { createActor, tokenBalance, usdc } from "./support/tokens";

describe("UC-06 claim_refund", () => {
  it("REQ-20: refuses to pay a contributor's refund to the wallet that sent it", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    const bob = await createActor();
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, alice.publicKey, {
        caller: bob.keypair,
        payTo: bob.publicKey,
      }),
      "ContributorMismatch",
    );

    expect(await tokenBalance(bob.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-20: refuses to pay a contributor's refund to the organizer", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, alice.publicKey, {
        caller: pool.organizer.keypair,
        payTo: pool.organizer.publicKey,
      }),
      "ContributorMismatch",
    );

    expect(await tokenBalance(pool.organizer.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-21: returns the contributor's recorded deposit from pool custody", async () => {
    const { pool, contributors } = await openPoolWithDeposits([
      usdc(100),
      usdc(200),
    ]);
    const [alice] = contributors;
    await expireAtDeadline(pool);

    await claimRefund(pool, alice.publicKey, { caller: alice.keypair });

    expect(await tokenBalance(alice.usdcAccount)).to.equal(usdc(100));
    expect(await tokenBalance(pool.vault)).to.equal(usdc(200));
    const account = await fetchPool(pool);
    expect(account.totalRefunded.toNumber()).to.equal(usdc(100));
  });

  it("REQ-22: closes the contribution record and returns its deposit to the contributor", async () => {
    const { pool, contributors } = await openPoolWithDeposits([
      usdc(100),
      usdc(200),
    ]);
    const [alice] = contributors;
    const record = findContributionRecord(pool.address, alice.publicKey);
    await expireAtDeadline(pool);
    const recordDeposit = await connection.getBalance(record);
    const before = await connection.getBalance(alice.publicKey);

    await claimRefund(pool, alice.publicKey);

    expect(await accountExists(record)).to.equal(false);
    expect(await connection.getBalance(alice.publicKey)).to.equal(
      before + recordDeposit,
    );
  });

  it("REQ-23: refuses a refund from a pool that is still funding", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;

    await expectError(claimRefund(pool, alice.publicKey), "PoolNotExpired");

    expect(await tokenBalance(alice.usdcAccount)).to.equal(0);
  });

  it("REQ-23: refuses a refund from a settled pool", async () => {
    const { pool, contributors } = await openPoolWithDeposits([
      usdc(100),
      usdc(400),
    ]);
    const [alice] = contributors;
    await settlePool(pool);

    await expectError(claimRefund(pool, alice.publicKey), "PoolNotExpired");

    expect(await tokenBalance(alice.usdcAccount)).to.equal(0);
  });

  it("REQ-24: refuses a second refund and moves nothing", async () => {
    const { pool, contributors } = await openPoolWithDeposits([
      usdc(100),
      usdc(200),
    ]);
    const [alice] = contributors;
    await expireAtDeadline(pool);
    await claimRefund(pool, alice.publicKey);

    await expectError(
      claimRefund(pool, alice.publicKey),
      "AccountNotInitialized",
    );

    expect(await tokenBalance(alice.usdcAccount)).to.equal(usdc(100));
    expect(await tokenBalance(pool.vault)).to.equal(usdc(200));
  });

  it("REQ-24: refuses a refund to a wallet that never contributed", async () => {
    const { pool } = await openPoolWithDeposits([usdc(100)]);
    const bystander = await createActor();
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, bystander.publicKey),
      "AccountNotInitialized",
    );

    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-35: lets a stranger send a refund, which still goes to the contributor", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    const stranger = await createActor();
    await expireAtDeadline(pool);

    await claimRefund(pool, alice.publicKey, { caller: stranger.keypair });

    expect(await tokenBalance(alice.usdcAccount)).to.equal(usdc(100));
    expect(await tokenBalance(stranger.usdcAccount)).to.equal(0);
  });

  it("REQ-35: pays a contributor whose USDC account no longer exists", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    await closeAccount(
      connection,
      payer,
      alice.usdcAccount,
      alice.publicKey,
      alice.keypair,
    );
    await expireAtDeadline(pool);

    await claimRefund(pool, alice.publicKey);

    expect(await tokenBalance(alice.usdcAccount)).to.equal(usdc(100));
  });

  it("REQ-36: closes the vault after the last refund and returns its deposit to the organizer", async () => {
    const deposits = [usdc(50), usdc(120), usdc(30)];
    const { pool, contributors } = await openPoolWithDeposits(deposits);
    await expireAtDeadline(pool);
    const vaultDeposit = await connection.getBalance(pool.vault);
    const before = await connection.getBalance(pool.organizer.publicKey);

    for (const contributor of contributors) {
      await claimRefund(pool, contributor.publicKey);
    }

    for (const [index, contributor] of contributors.entries()) {
      expect(await tokenBalance(contributor.usdcAccount)).to.equal(
        deposits[index],
      );
    }
    expect(await accountExists(pool.vault)).to.equal(false);
    expect(await connection.getBalance(pool.organizer.publicKey)).to.equal(
      before + vaultDeposit,
    );
    const account = await fetchPool(pool);
    expect(account.totalRefunded.toNumber()).to.equal(usdc(200));
  });
});
