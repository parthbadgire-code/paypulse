import {
  AuthorityType,
  closeAccount,
  createAccount,
  createAssociatedTokenAccountIdempotentInstruction,
  setAuthority,
} from "@solana/spl-token";
import { Keypair, Transaction } from "@solana/web3.js";
import { expect } from "chai";
import { GRACE_PERIOD, travelTo } from "./support/clock";
import { accountExists, connection, payer, provider } from "./support/env";
import { expectError } from "./support/expect";
import { findContributionRecord } from "./support/pda";
import {
  claimRefund,
  contribute,
  expireAtDeadline,
  expirePool,
  fetchPool,
  openPool,
  openPoolWithDeposits,
  refundOf,
  settlePool,
} from "./support/pools";
import {
  createActor,
  createOtherToken,
  sendStrayUsdc,
  tokenBalance,
  usdc,
  USDC_MINT,
  usdcSupply,
} from "./support/tokens";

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

  it("REQ-35: pays a contributor whose USDC account was closed, once the sender recreates it", async () => {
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

    await provider.sendAndConfirm(
      new Transaction().add(
        createAssociatedTokenAccountIdempotentInstruction(
          payer.publicKey,
          alice.usdcAccount,
          alice.publicKey,
          USDC_MINT,
        ),
        await refundOf(pool, alice.publicKey).instruction(),
      ),
    );

    expect(await tokenBalance(alice.usdcAccount)).to.equal(usdc(100));
  });

  it("REQ-35: sends several refunds in one transaction, the last of which closes the vault", async () => {
    const deposits = [usdc(50), usdc(120), usdc(30)];
    const { pool, contributors } = await openPoolWithDeposits(deposits);
    await expireAtDeadline(pool);

    const refunds = await Promise.all(
      contributors.map((contributor) =>
        refundOf(pool, contributor.publicKey).instruction(),
      ),
    );
    await provider.sendAndConfirm(new Transaction().add(...refunds));

    for (const [index, contributor] of contributors.entries()) {
      expect(await tokenBalance(contributor.usdcAccount)).to.equal(
        deposits[index],
      );
    }
    expect(await accountExists(pool.vault)).to.equal(false);
  });

  it("REQ-41: pays into another USDC account the contributor owns, when the contributor sends the refund", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    const secondAccount = await createAccount(
      connection,
      payer,
      USDC_MINT,
      alice.publicKey,
      Keypair.generate(),
    );
    await expireAtDeadline(pool);

    await claimRefund(pool, alice.publicKey, {
      caller: alice.keypair,
      payInto: secondAccount,
    });

    expect(await tokenBalance(secondAccount)).to.equal(usdc(100));
    expect(await tokenBalance(alice.usdcAccount)).to.equal(0);
  });

  it("REQ-45: refuses to let anyone else choose which of the contributor's accounts is paid", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    const stranger = await createActor();
    const secondAccount = await createAccount(
      connection,
      payer,
      USDC_MINT,
      alice.publicKey,
      Keypair.generate(),
    );
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, alice.publicKey, {
        caller: stranger.keypair,
        payInto: secondAccount,
      }),
      "RefundAccountNotAssociated",
    );

    expect(await tokenBalance(secondAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-41: still refunds a contributor whose associated account now belongs to someone else", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    const bob = await createActor();
    await setAuthority(
      connection,
      payer,
      alice.usdcAccount,
      alice.keypair,
      AuthorityType.AccountOwner,
      bob.publicKey,
    );
    const secondAccount = await createAccount(
      connection,
      payer,
      USDC_MINT,
      alice.publicKey,
      Keypair.generate(),
    );
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, alice.publicKey),
      "ConstraintTokenOwner",
    );
    await claimRefund(pool, alice.publicKey, {
      caller: alice.keypair,
      payInto: secondAccount,
    });

    expect(await tokenBalance(secondAccount)).to.equal(usdc(100));
    expect(await tokenBalance(alice.usdcAccount)).to.equal(0);
  });

  it("REQ-41: refuses to pay into a USDC account the contributor does not own", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    const bob = await createActor();
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, alice.publicKey, {
        caller: alice.keypair,
        payInto: bob.usdcAccount,
      }),
      "ConstraintTokenOwner",
    );

    expect(await tokenBalance(bob.usdcAccount)).to.equal(0);
    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-41: refuses to pay into an account of another token", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    const other = await createOtherToken(alice.publicKey);
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, alice.publicKey, {
        caller: alice.keypair,
        payInto: other.account,
      }),
      "ConstraintTokenMint",
    );

    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-42: refuses a mint other than the pool's", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    const other = await createOtherToken(alice.publicKey);
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, alice.publicKey, { mint: other.mint }),
      "ConstraintAddress",
    );

    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-24: refuses a record that belongs to another pool", async () => {
    const organizer = await createActor();
    const alice = await createActor(usdc(200));
    const first = await openPool({ organizer });
    const second = await openPool({ organizer, poolId: first.poolId.addn(1) });
    await contribute(first, alice, usdc(100));
    await contribute(second, alice, usdc(100));
    await travelTo(second.deadline);
    await expirePool(second);

    await expectError(
      claimRefund(second, alice.publicKey, {
        record: findContributionRecord(first.address, alice.publicKey),
      }),
      "ConstraintSeeds",
    );

    expect(await tokenBalance(second.vault)).to.equal(usdc(100));
  });

  it("REQ-36: refuses to send the vault's deposit to a wallet other than the organizer", async () => {
    const { pool, contributors } = await openPoolWithDeposits([usdc(100)]);
    const [alice] = contributors;
    await expireAtDeadline(pool);

    await expectError(
      claimRefund(pool, alice.publicKey, { rentReceiver: alice.publicKey }),
      "ConstraintAddress",
    );

    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-42: keeps USDC sent outside a deposit out of every refund and burns it with the last one", async () => {
    const { pool, contributors } = await openPoolWithDeposits([
      usdc(100),
      usdc(50),
    ]);
    const [alice, bob] = contributors;
    await sendStrayUsdc(pool.vault, usdc(2));
    await expireAtDeadline(pool);

    await claimRefund(pool, alice.publicKey);

    expect(await tokenBalance(alice.usdcAccount)).to.equal(usdc(100));
    expect(await tokenBalance(pool.vault)).to.equal(usdc(52));

    // More arrives between the refunds. It changes nothing either.
    await sendStrayUsdc(pool.vault, usdc(1));
    const supply = await usdcSupply();
    await claimRefund(pool, bob.publicKey);

    expect(await tokenBalance(bob.usdcAccount)).to.equal(usdc(50));
    expect(await tokenBalance(pool.organizer.usdcAccount)).to.equal(0);
    expect(await accountExists(pool.vault)).to.equal(false);
    expect(supply - (await usdcSupply())).to.equal(BigInt(usdc(3)));
  });

  it("REQ-36: refunds an organizer who also paid in, closing the vault in the same step", async () => {
    const organizer = await createActor(usdc(100));
    const pool = await openPool({ organizer });
    await contribute(pool, organizer, usdc(100));
    await expireAtDeadline(pool);

    await claimRefund(pool, organizer.publicKey);

    expect(await tokenBalance(organizer.usdcAccount)).to.equal(usdc(100));
    expect(await accountExists(pool.vault)).to.equal(false);
  });

  it("REQ-34: returns every deposit of a full pool its recipient left uncollected", async () => {
    const deposits = [usdc(200), usdc(300)];
    const { pool, contributors } = await openPoolWithDeposits(deposits);
    await travelTo(pool.deadline + GRACE_PERIOD);
    await expirePool(pool);

    for (const contributor of contributors) {
      await claimRefund(pool, contributor.publicKey);
    }

    for (const [index, contributor] of contributors.entries()) {
      expect(await tokenBalance(contributor.usdcAccount)).to.equal(
        deposits[index],
      );
    }
    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(0);
    expect(await accountExists(pool.vault)).to.equal(false);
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
