import { describe, expect, it } from "vitest";
import { nextStep } from "./next-step";
import { SETTLEMENT_GRACE_PERIOD } from "./pool";
import { testContribution, testPool, wallet } from "./testing";

const FULL = 500_000_000n;

describe("nextStep", () => {
  describe("while the pool is collecting", () => {
    const pool = testPool();
    const situation = {
      phase: "open" as const,
      now: 10,
      canPayIn: true,
      contributions: [],
    };

    it("lets a connected wallet contribute", () => {
      expect(nextStep(pool, { ...situation, viewer: wallet() })).toEqual({
        kind: "contribute",
      });
    });

    it("tells a wallet outside the group how to get in", () => {
      const step = nextStep(pool, {
        ...situation,
        viewer: wallet(),
        canPayIn: false,
      });

      expect(step).toMatchObject({
        kind: "wait",
        message: expect.stringContaining("invite link"),
      });
    });

    it("asks a visitor to connect", () => {
      expect(nextStep(pool, { ...situation, viewer: null }).kind).toBe("wait");
    });
  });

  describe("once the pool is full", () => {
    const pool = testPool({ raised: FULL });
    const contributions = [testContribution(pool, wallet(), FULL)];
    const graceEnd = pool.deadline + SETTLEMENT_GRACE_PERIOD;

    it("lets the recipient collect", () => {
      const step = nextStep(pool, {
        phase: "full",
        now: 10,
        viewer: pool.recipient,
        canPayIn: true,
        contributions,
      });

      expect(step).toEqual({ kind: "settle" });
    });

    it("still lets the recipient collect after the grace period", () => {
      const step = nextStep(pool, {
        phase: "full",
        now: graceEnd + 1,
        viewer: pool.recipient,
        canPayIn: true,
        contributions,
      });

      expect(step).toEqual({ kind: "settle" });
    });

    it("makes everyone else wait during the grace period", () => {
      const step = nextStep(pool, {
        phase: "full",
        now: graceEnd - 1,
        viewer: wallet(),
        canPayIn: true,
        contributions,
      });

      expect(step.kind).toBe("wait");
    });

    it("lets anyone close an uncollected pool after the grace period", () => {
      const step = nextStep(pool, {
        phase: "full",
        now: graceEnd,
        viewer: wallet(),
        canPayIn: true,
        contributions,
      });

      expect(step).toEqual({
        kind: "expire",
        uncollected: true,
        contributions,
      });
    });

    it("never offers the organizer the money", () => {
      const step = nextStep(pool, {
        phase: "full",
        now: 10,
        viewer: pool.organizer,
        canPayIn: true,
        contributions,
      });

      expect(step.kind).toBe("wait");
    });
  });

  describe("once the deadline has passed short of the target", () => {
    const pool = testPool({ raised: 100n });
    const contributions = [testContribution(pool, wallet(), 100n)];

    it("lets a connected wallet close the pool and return what it holds", () => {
      const step = nextStep(pool, {
        phase: "overdue",
        now: 2000,
        viewer: wallet(),
        canPayIn: true,
        contributions,
      });

      expect(step).toEqual({
        kind: "expire",
        uncollected: false,
        contributions,
      });
    });

    it("asks a visitor to connect", () => {
      const step = nextStep(pool, {
        phase: "overdue",
        now: 2000,
        viewer: null,
        canPayIn: true,
        contributions,
      });

      expect(step.kind).toBe("wait");
    });
  });

  describe("once the pool has paid out", () => {
    const pool = testPool({ raised: FULL, status: "settled" });
    const contributor = wallet();
    const contributions = [testContribution(pool, contributor, FULL)];
    const situation = {
      phase: "settled" as const,
      canPayIn: true,
      now: 10,
      contributions,
    };

    it("offers a contributor their record's deposit back", () => {
      expect(nextStep(pool, { ...situation, viewer: contributor })).toEqual({
        kind: "closeRecord",
      });
    });

    it("has nothing left for anyone else to do", () => {
      expect(nextStep(pool, { ...situation, viewer: wallet() }).kind).toBe(
        "wait",
      );
    });
  });

  describe("once the pool has expired", () => {
    const pool = testPool({ raised: 300n, status: "expired" });
    const alice = wallet();
    const bob = wallet();
    const contributions = [
      testContribution(pool, alice, 100n),
      testContribution(pool, bob, 200n),
    ];
    const situation = { phase: "expired" as const, canPayIn: true, now: 2000 };

    it("offers a contributor their own deposit first", () => {
      const step = nextStep(pool, { ...situation, viewer: bob, contributions });

      expect(step).toEqual({ kind: "refund", contribution: contributions[1] });
    });

    it("lets anyone else send back every deposit still held", () => {
      const step = nextStep(pool, {
        ...situation,
        viewer: wallet(),
        canPayIn: true,
        contributions,
      });

      expect(step).toEqual({ kind: "refundAll", contributions });
    });

    it("says so when everyone has been refunded", () => {
      const step = nextStep(pool, {
        ...situation,
        viewer: alice,
        canPayIn: true,
        contributions: [],
      });

      expect(step).toMatchObject({
        kind: "wait",
        message: expect.stringContaining("Everyone has their money back"),
      });
    });

    it("says so when nothing was ever paid in", () => {
      const step = nextStep(testPool({ status: "expired" }), {
        ...situation,
        viewer: alice,
        canPayIn: true,
        contributions: [],
      });

      expect(step).toMatchObject({
        kind: "wait",
        message: expect.stringContaining("nothing in it"),
      });
    });
  });

  it("has nothing to offer on a cancelled pool, not even to its organizer", () => {
    const pool = testPool({ status: "cancelled" });

    const step = nextStep(pool, {
      phase: "cancelled",
      now: 10,
      viewer: pool.organizer,
      canPayIn: true,
      contributions: [],
    });

    expect(step.kind).toBe("wait");
  });
});
