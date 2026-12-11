import { describe, expect, it } from "vitest";
import {
  collectionWindowOver,
  poolPhase,
  remaining,
  SETTLEMENT_GRACE_PERIOD,
} from "./pool";
import { testPool } from "./testing";

describe("poolPhase", () => {
  it("is open while the pool is short and the deadline is ahead", () => {
    expect(poolPhase(testPool({ raised: 100n }), 999)).toBe("open");
  });

  it("is overdue from the deadline on while the pool is short", () => {
    expect(poolPhase(testPool({ raised: 100n }), 1000)).toBe("overdue");
  });

  it("is full once the target is met, before and after the deadline", () => {
    const pool = testPool({ raised: 500_000_000n });

    expect(poolPhase(pool, 10)).toBe("full");
    expect(poolPhase(pool, 5000)).toBe("full");
  });

  it.each(["settled", "expired", "cancelled"] as const)(
    "is %s once the program says so, whatever the clock reads",
    (status) => {
      expect(poolPhase(testPool({ status }), 10)).toBe(status);
    },
  );
});

describe("collectionWindowOver", () => {
  it("turns true exactly 7 days after the deadline", () => {
    const pool = testPool();
    const graceEnd = pool.deadline + SETTLEMENT_GRACE_PERIOD;

    expect(collectionWindowOver(pool, graceEnd - 1)).toBe(false);
    expect(collectionWindowOver(pool, graceEnd)).toBe(true);
  });
});

describe("remaining", () => {
  it("is what the pool still needs", () => {
    expect(remaining(testPool({ raised: 120_000_000n }))).toBe(380_000_000n);
  });
});
