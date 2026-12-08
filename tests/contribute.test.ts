import { PublicKey } from "@solana/web3.js";
import { expect } from "chai";
import { travelTo } from "./support/clock";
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
  createUsdcMint,
  tokenBalance,
  usdc,
} from "./support/tokens";

describe("UC-03 contribute", () => {
  let mint: PublicKey;

  before(async () => {
    mint = await createUsdcMint();
  });

  it("REQ-04: moves the deposit from the contributor into pool custody", async () => {
    const pool = await openPool(mint);
    const contributor = await createActor(mint, usdc(200));

    await contribute(pool, contributor, usdc(100));

    expect(await tokenBalance(contributor.usdcAccount)).to.equal(usdc(100));
    expect(await tokenBalance(pool.vault)).to.equal(usdc(100));
  });

  it("REQ-05: adds the deposit to the pool's total", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(150)]);
    const contributor = await createActor(mint, usdc(50));

    await contribute(pool, contributor, usdc(50));

    const account = await fetchPool(pool);
    expect(account.totalContributed.toNumber()).to.equal(usdc(200));
  });

  it("REQ-06: adds the deposit to the contributor's recorded contribution", async () => {
    const pool = await openPool(mint);
    const contributor = await createActor(mint, usdc(100));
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
    const pool = await openPool(mint);
    const contributor = await createActor(mint, usdc(200));

    await expectError(
      contribute(pool, contributor, 0),
      "ZeroContributionAmount",
    );

    expect(await tokenBalance(contributor.usdcAccount)).to.equal(usdc(200));
    expect(await tokenBalance(pool.vault)).to.equal(0);
  });

  it("REQ-08: refuses a deposit into a settled pool", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(500)]);
    await settlePool(pool);
    const contributor = await createActor(mint, usdc(50));

    await expectError(
      contribute(pool, contributor, usdc(50)),
      "PoolNotFunding",
    );
  });

  it("REQ-08: refuses a deposit into an expired pool", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(300)]);
    await expireAtDeadline(pool);
    const contributor = await createActor(mint, usdc(50));

    await expectError(
      contribute(pool, contributor, usdc(50)),
      "PoolNotFunding",
    );
  });

  it("REQ-09: refuses a deposit once the deadline has arrived", async () => {
    const pool = await openPool(mint);
    const contributor = await createActor(mint, usdc(50));
    await travelTo(pool.deadline);

    await expectError(
      contribute(pool, contributor, usdc(50)),
      "PoolDeadlinePassed",
    );

    expect(statusOf(await fetchPool(pool))).to.equal("funding");
    expect(await tokenBalance(pool.vault)).to.equal(0);
  });

  it("REQ-10: refuses a deposit larger than the amount still needed", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(450)]);
    const contributor = await createActor(mint, usdc(60));

    await expectError(
      contribute(pool, contributor, usdc(60)),
      "ContributionExceedsTarget",
    );

    expect(await tokenBalance(pool.vault)).to.equal(usdc(450));
  });

  it("REQ-10: accepts a deposit of exactly the amount still needed", async () => {
    const { pool } = await openPoolWithDeposits(mint, [usdc(450)]);
    const contributor = await createActor(mint, usdc(60));

    await contribute(pool, contributor, usdc(50));

    const account = await fetchPool(pool);
    expect(account.totalContributed.toNumber()).to.equal(usdc(500));
    expect(await tokenBalance(pool.vault)).to.equal(usdc(500));
  });

  it("refuses a deposit in a token other than the pool's mint", async () => {
    const pool = await openPool(mint);
    const otherMint = await createUsdcMint();
    const contributor = await createActor(otherMint, usdc(100));

    await expectError(
      contribute(pool, contributor, usdc(100)),
      "ConstraintTokenMint",
    );
  });
});
