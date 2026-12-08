import { BN } from "@coral-xyz/anchor";
import { getAccount } from "@solana/spl-token";
import { PublicKey } from "@solana/web3.js";
import { expect } from "chai";
import { chainTime, DAY, HOUR } from "./support/clock";
import { connection } from "./support/env";
import { expectError } from "./support/expect";
import { findPool } from "./support/pda";
import { createPool, fetchPool, openPool, statusOf } from "./support/pools";
import { Actor, createActor, createUsdcMint, usdc } from "./support/tokens";

describe("UC-01 create_pool", () => {
  let mint: PublicKey;
  let organizer: Actor;
  let recipient: Actor;

  before(async () => {
    mint = await createUsdcMint();
  });

  beforeEach(async () => {
    organizer = await createActor(mint);
    recipient = await createActor(mint);
  });

  it("REQ-01: creates an active pool with nothing contributed", async () => {
    const deadline = (await chainTime()) + DAY;

    const fixture = await openPool(mint, {
      organizer,
      recipient,
      poolId: new BN(7),
      target: usdc(500),
      deadline,
    });

    const pool = await fetchPool(fixture);
    expect(statusOf(pool)).to.equal("funding");
    expect(pool.totalContributed.toNumber()).to.equal(0);
    expect(pool.totalRefunded.toNumber()).to.equal(0);
    expect(pool.targetAmount.toNumber()).to.equal(usdc(500));
    expect(pool.deadline.toNumber()).to.equal(deadline);
    expect(pool.poolId.toNumber()).to.equal(7);
    expect(pool.organizer.toBase58()).to.equal(organizer.publicKey.toBase58());
    expect(pool.recipient.toBase58()).to.equal(recipient.publicKey.toBase58());
    expect(pool.usdcMint.toBase58()).to.equal(mint.toBase58());
  });

  it("REQ-01: opens an empty vault that only the pool controls", async () => {
    const fixture = await openPool(mint, { organizer, recipient });

    const vault = await getAccount(connection, fixture.vault);
    expect(Number(vault.amount)).to.equal(0);
    expect(vault.mint.toBase58()).to.equal(mint.toBase58());
    expect(vault.owner.toBase58()).to.equal(fixture.address.toBase58());
  });

  it("REQ-02: refuses a target of zero", async () => {
    const poolId = new BN(1);

    await expectError(
      createPool({
        organizer,
        recipient: recipient.publicKey,
        mint,
        poolId,
        target: 0,
        deadline: (await chainTime()) + DAY,
      }),
      "InvalidTargetAmount",
    );

    const pool = findPool(organizer.publicKey, poolId);
    expect(await connection.getAccountInfo(pool)).to.equal(null);
  });

  it("REQ-03: refuses a deadline in the past", async () => {
    await expectError(
      createPool({
        organizer,
        recipient: recipient.publicKey,
        mint,
        poolId: new BN(1),
        target: usdc(500),
        deadline: (await chainTime()) - HOUR,
      }),
      "DeadlineInPast",
    );
  });

  it("REQ-03: refuses a deadline equal to the current time", async () => {
    await expectError(
      createPool({
        organizer,
        recipient: recipient.publicKey,
        mint,
        poolId: new BN(1),
        target: usdc(500),
        deadline: await chainTime(),
      }),
      "DeadlineInPast",
    );
  });
});
