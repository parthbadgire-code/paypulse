import { BN } from "@coral-xyz/anchor";
import { getAccount } from "@solana/spl-token";
import { expect } from "chai";
import { chainTime, DAY, HOUR } from "./support/clock";
import { connection } from "./support/env";
import { expectError } from "./support/expect";
import { findPool } from "./support/pda";
import {
  createPool,
  DEFAULT_TITLE,
  fetchPool,
  openPool,
  statusOf,
} from "./support/pools";
import {
  Actor,
  createActor,
  createOtherToken,
  usdc,
  USDC_MINT,
} from "./support/tokens";

describe("UC-01 create_pool", () => {
  let organizer: Actor;
  let recipient: Actor;

  beforeEach(async () => {
    organizer = await createActor();
    recipient = await createActor();
  });

  it("REQ-01: creates an active pool with nothing contributed", async () => {
    const deadline = (await chainTime()) + DAY;

    const fixture = await openPool({
      organizer,
      recipient,
      poolId: new BN(7),
      target: usdc(500),
      deadline,
      title: "Ski trip cabin",
    });

    const pool = await fetchPool(fixture);
    expect(pool.title).to.equal("Ski trip cabin");
    expect(statusOf(pool)).to.equal("funding");
    expect(pool.totalContributed.toNumber()).to.equal(0);
    expect(pool.totalRefunded.toNumber()).to.equal(0);
    expect(pool.targetAmount.toNumber()).to.equal(usdc(500));
    expect(pool.deadline.toNumber()).to.equal(deadline);
    expect(pool.poolId.toNumber()).to.equal(7);
    expect(pool.organizer.toBase58()).to.equal(organizer.publicKey.toBase58());
    expect(pool.recipient.toBase58()).to.equal(recipient.publicKey.toBase58());
    expect(pool.usdcMint.toBase58()).to.equal(USDC_MINT.toBase58());
  });

  it("REQ-01: opens an empty vault that only the pool controls", async () => {
    const fixture = await openPool({ organizer, recipient });

    const vault = await getAccount(connection, fixture.vault);
    expect(Number(vault.amount)).to.equal(0);
    expect(vault.mint.toBase58()).to.equal(USDC_MINT.toBase58());
    expect(vault.owner.toBase58()).to.equal(fixture.address.toBase58());
  });

  it("REQ-02: refuses a target of zero", async () => {
    const poolId = new BN(1);

    await expectError(
      createPool({
        organizer,
        recipient: recipient.publicKey,
        poolId,
        target: 0,
        deadline: (await chainTime()) + DAY,
        title: DEFAULT_TITLE,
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
        poolId: new BN(1),
        target: usdc(500),
        deadline: (await chainTime()) - HOUR,
        title: DEFAULT_TITLE,
      }),
      "DeadlineInPast",
    );
  });

  it("REQ-03: refuses a deadline equal to the current time", async () => {
    await expectError(
      createPool({
        organizer,
        recipient: recipient.publicKey,
        poolId: new BN(1),
        target: usdc(500),
        deadline: await chainTime(),
        title: DEFAULT_TITLE,
      }),
      "DeadlineInPast",
    );
  });

  it("REQ-30: refuses a pool in a token other than USDC", async () => {
    const other = await createOtherToken(organizer.publicKey);

    await expectError(
      createPool({
        organizer,
        recipient: recipient.publicKey,
        mint: other.mint,
        poolId: new BN(1),
        target: usdc(500),
        deadline: (await chainTime()) + DAY,
        title: DEFAULT_TITLE,
      }),
      "UnsupportedMint",
    );
  });

  describe("title", () => {
    /** Opens an otherwise valid pool with the given title. */
    function openTitled(title: string) {
      return openPool({ organizer, recipient, title });
    }

    it("REQ-28: refuses an empty title", async () => {
      await expectError(openTitled(""), "EmptyTitle");
    });

    it("REQ-28: refuses a title of only whitespace", async () => {
      await expectError(openTitled("   "), "EmptyTitle");
    });

    it("REQ-29: refuses a title longer than 64 bytes", async () => {
      await expectError(openTitled("a".repeat(65)), "TitleTooLong");
    });

    it("REQ-29: counts the limit in bytes, not characters", async () => {
      // 17 four-byte characters are 68 bytes.
      await expectError(openTitled("🏡".repeat(17)), "TitleTooLong");
    });

    it("REQ-29: stores a title of exactly 64 bytes", async () => {
      const title = "a".repeat(64);

      const pool = await fetchPool(await openTitled(title));

      expect(pool.title).to.equal(title);
    });
  });
});
