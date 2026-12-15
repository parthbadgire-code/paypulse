import { BN } from "@coral-xyz/anchor";
import { Keypair, Transaction } from "@solana/web3.js";
import { expect } from "chai";
import { chainTime, DAY } from "./support/clock";
import { accountExists, program } from "./support/env";
import { eventsOf } from "./support/events";
import { expectError, expectFailureLog } from "./support/expect";
import {
  ensureMember,
  GroupFixture,
  joinGroup,
  openGroup,
  resetInvite,
} from "./support/groups";
import { findMember, findPool } from "./support/pda";
import {
  claimRefund,
  contribute,
  createPool,
  DEFAULT_TITLE,
  depositAs,
  expireAtDeadline,
  fetchPool,
  openPool,
  settlePool,
} from "./support/pools";
import { Actor, createActor, tokenBalance, usdc } from "./support/tokens";

describe("UC-10 create_group", () => {
  it("REQ-46: stores the group and its invite key", async () => {
    const group = await openGroup(undefined, "Flat 4B");

    const account = await program.account.group.fetch(group.address);
    expect(account.name).to.equal("Flat 4B");
    expect(account.creator.equals(group.creator.publicKey)).to.equal(true);
    expect(account.inviteKey.equals(group.invite.publicKey)).to.equal(true);
  });

  it("REQ-46: makes the creator the first member", async () => {
    const group = await openGroup();

    const member = await program.account.member.fetch(
      findMember(group.address, group.creator.publicKey),
    );
    expect(member.group.equals(group.address)).to.equal(true);
    expect(member.wallet.equals(group.creator.publicKey)).to.equal(true);
  });

  it("REQ-47: refuses an empty name", async () => {
    await expectError(openGroup(undefined, ""), "EmptyGroupName");
  });

  it("REQ-47: refuses a name of only whitespace", async () => {
    await expectError(openGroup(undefined, "   "), "EmptyGroupName");
  });

  it("REQ-47: refuses a name longer than 64 bytes", async () => {
    await expectError(openGroup(undefined, "a".repeat(65)), "GroupNameTooLong");
  });

  it("REQ-47: stores a name of exactly 64 bytes", async () => {
    const name = "a".repeat(64);
    const group = await openGroup(undefined, name);

    const account = await program.account.group.fetch(group.address);
    expect(account.name).to.equal(name);
  });
});

describe("UC-11 join_group", () => {
  let group: GroupFixture;
  let friend: Actor;

  beforeEach(async () => {
    group = await openGroup();
    friend = await createActor();
  });

  it("REQ-48: lets the holder of the invite join", async () => {
    const signature = await joinGroup(group, friend);

    const member = await program.account.member.fetch(
      findMember(group.address, friend.publicKey),
    );
    expect(member.wallet.equals(friend.publicKey)).to.equal(true);
    const [event] = await eventsOf(signature);
    expect(event.name).to.equal("memberJoined");
  });

  it("REQ-48: refuses any other key", async () => {
    await expectError(
      joinGroup(group, friend, Keypair.generate()),
      "InvalidInvite",
    );
    expect(
      await accountExists(findMember(group.address, friend.publicKey)),
    ).to.equal(false);
  });

  it("REQ-48: refuses the invite of another group", async () => {
    const other = await openGroup();

    await expectError(joinGroup(group, friend, other.invite), "InvalidInvite");
  });

  it("REQ-48: refuses an invite key that did not sign", async () => {
    const instruction = await program.methods
      .joinGroup()
      .accounts({
        wallet: friend.publicKey,
        invite: group.invite.publicKey,
        group: group.address,
      })
      .instruction();
    const invite = instruction.keys.find((key) =>
      key.pubkey.equals(group.invite.publicKey),
    )!;
    invite.isSigner = false;

    await expectError(
      program.provider.sendAndConfirm!(new Transaction().add(instruction), [
        friend.keypair,
      ]),
      "AccountNotSigner",
    );
  });

  it("REQ-48: refuses to join twice", async () => {
    await joinGroup(group, friend);
    // A new block, so the second attempt is not the same transaction.
    await createActor();

    await expectFailureLog(joinGroup(group, friend), "already in use");
  });
});

describe("UC-12 reset_invite", () => {
  it("REQ-49: replaces the invite and keeps the members", async () => {
    const group = await openGroup();
    const [early, late] = [await createActor(), await createActor()];
    await joinGroup(group, early);
    const next = Keypair.generate();

    await resetInvite(group, next.publicKey);

    await expectError(joinGroup(group, late), "InvalidInvite");
    await joinGroup(group, late, next);
    for (const wallet of [early, late]) {
      expect(
        await accountExists(findMember(group.address, wallet.publicKey)),
      ).to.equal(true);
    }
  });

  it("REQ-49: refuses a member who did not create the group", async () => {
    const group = await openGroup();
    const friend = await createActor();
    await joinGroup(group, friend);

    await expectError(
      resetInvite(group, Keypair.generate().publicKey, friend),
      "UnauthorizedCreator",
    );
  });
});

describe("Pools inside a group", () => {
  it("REQ-50: records the group of a pool", async () => {
    const group = await openGroup();
    const pool = await openPool({ group });

    expect((await fetchPool(pool)).group.equals(group.address)).to.equal(true);
  });

  it("REQ-50: lets any member open a pool, not only the creator", async () => {
    const group = await openGroup();
    const friend = await createActor();
    await joinGroup(group, friend);

    const pool = await openPool({ group, organizer: friend });

    expect((await fetchPool(pool)).organizer.equals(friend.publicKey)).to.equal(
      true,
    );
  });

  it("REQ-50: refuses a pool opened by someone outside the group", async () => {
    const group = await openGroup();
    const outsider = await createActor();
    const terms = {
      organizer: outsider,
      recipient: outsider.publicKey,
      poolId: new BN(1),
      target: usdc(10),
      deadline: (await chainTime()) + DAY,
      title: DEFAULT_TITLE,
    };

    await expectError(
      createPool({
        ...terms,
        membership: findMember(group.address, outsider.publicKey),
      }),
      "AccountNotInitialized",
    );
    await expectError(
      createPool({
        ...terms,
        membership: findMember(group.address, group.creator.publicKey),
      }),
      "NotGroupMember",
    );
    expect(
      await accountExists(findPool(outsider.publicKey, terms.poolId)),
    ).to.equal(false);
  });

  describe("contribute", () => {
    it("REQ-51: refuses a wallet that is not a member", async () => {
      const pool = await openPool();
      const outsider = await createActor(usdc(50));

      await expectError(
        depositAs(
          pool,
          outsider,
          usdc(50),
          findMember(pool.group.address, outsider.publicKey),
        ),
        "AccountNotInitialized",
      );
      expect(await tokenBalance(pool.vault)).to.equal(0);
    });

    it("REQ-51: refuses the membership of someone else", async () => {
      const pool = await openPool();
      const outsider = await createActor(usdc(50));

      await expectError(
        depositAs(
          pool,
          outsider,
          usdc(50),
          findMember(pool.group.address, pool.organizer.publicKey),
        ),
        "NotGroupMember",
      );
    });

    it("REQ-51: refuses a membership in another group", async () => {
      const pool = await openPool();
      const outsider = await createActor(usdc(50));
      const own = await openGroup(outsider);

      await expectError(
        depositAs(
          pool,
          outsider,
          usdc(50),
          findMember(own.address, outsider.publicKey),
        ),
        "NotGroupMember",
      );
    });
  });

  it("REQ-52: pays a recipient who is not a member", async () => {
    const pool = await openPool({ target: usdc(50) });
    await contribute(pool, await createActor(usdc(50)), usdc(50));
    expect(
      await accountExists(
        findMember(pool.group.address, pool.recipient.publicKey),
      ),
    ).to.equal(false);

    await settlePool(pool);

    expect(await tokenBalance(pool.recipient.usdcAccount)).to.equal(usdc(50));
  });

  it("REQ-52: refunds do not depend on the group", async () => {
    const pool = await openPool();
    const friend = await createActor(usdc(50));
    await ensureMember(pool.group, friend);
    await contribute(pool, friend, usdc(50));
    await resetInvite(pool.group, Keypair.generate().publicKey);
    await expireAtDeadline(pool);

    await claimRefund(pool, friend.publicKey);

    expect(await tokenBalance(friend.usdcAccount)).to.equal(usdc(50));
  });
});
