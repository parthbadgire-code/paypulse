import { describe, expect, it } from "vitest";
import {
  closingTime,
  EMPTY_POOL_FORM,
  toPoolTerms,
  validateContribution,
  validateNote,
  validateTarget,
  validateTitle,
} from "./pool-form";
import { wallet } from "./program/testing";
import { usdc } from "./usdc";

describe("validateContribution", () => {
  const limits = { remaining: usdc(100), balance: usdc(1000) };

  it("accepts an amount the pool needs and the wallet holds", () => {
    expect(validateContribution("25", limits)).toBe(true);
  });

  it("accepts exactly what the pool still needs", () => {
    expect(validateContribution("100", limits)).toBe(true);
  });

  it.each(["", "0", "abc"])("refuses %j", (text) => {
    expect(validateContribution(text, limits)).toContain("above zero");
  });

  it("refuses more than the pool still needs", () => {
    expect(validateContribution("100.01", limits)).toContain("only needs 100");
  });

  it("refuses more than the wallet holds", () => {
    expect(
      validateContribution("50", { remaining: usdc(100), balance: usdc(20) }),
    ).toContain("holds 20");
  });

  it("refuses less than 1 USDC", () => {
    expect(validateContribution("0.5", limits)).toContain("smallest");
  });

  it("accepts less than 1 USDC when that is exactly what is left", () => {
    const last = { remaining: 400_000n, balance: usdc(1000) };

    expect(validateContribution("0.4", last)).toBe(true);
    expect(validateContribution("0.3", last)).toContain("last 0.4");
  });
});

describe("validateNote", () => {
  it("accepts no note at all", () => {
    expect(validateNote("")).toBe(true);
  });

  it("accepts 80 bytes and refuses 81", () => {
    expect(validateNote("a".repeat(80))).toBe(true);
    expect(validateNote("a".repeat(81))).not.toBe(true);
  });

  it("counts bytes, not characters", () => {
    // Each of these is four bytes of UTF-8.
    expect(validateNote("🎉".repeat(20))).toBe(true);
    expect(validateNote("🎉".repeat(21))).not.toBe(true);
  });
});

describe("validateTitle", () => {
  it("refuses a title of only spaces", () => {
    expect(validateTitle("   ")).not.toBe(true);
  });

  it("accepts 64 bytes and refuses 65", () => {
    expect(validateTitle("a".repeat(64))).toBe(true);
    expect(validateTitle("a".repeat(65))).not.toBe(true);
  });
});

describe("validateTarget", () => {
  it("accepts a positive USDC target", () => {
    expect(validateTarget("1200")).toBe(true);
    expect(validateTarget("49.50")).toBe(true);
  });

  it("refuses zero or amounts above u64::MAX", () => {
    expect(validateTarget("0")).toContain("above zero");
    expect(validateTarget("18446744073710")).toContain("too large");
  });
});

describe("closingTime", () => {
  it("adds the chosen span to the device's clock", () => {
    expect(closingTime({ closes: "hour", customTime: "" }, 1000)).toBe(4600);
  });

  it("reads a picked time", () => {
    const picked = "2030-01-02T03:04";

    expect(closingTime({ closes: "custom", customTime: picked }, 1000)).toBe(
      Date.parse(picked) / 1000,
    );
  });

  it("is unknown while the picked time is empty", () => {
    expect(closingTime({ closes: "custom", customTime: "" }, 1000)).toBeNull();
  });
});

describe("toPoolTerms", () => {
  const mint = wallet();
  const context = { mint, deviceNow: 1000, clockOffset: 50 };
  const complete = {
    ...EMPTY_POOL_FORM,
    group: wallet().toBase58(),
    title: "  Lisbon villa  ",
    target: "1200",
    recipient: wallet().toBase58(),
    closes: "hour",
  } as const;

  it("trims the title and moves the deadline onto the validator's clock", () => {
    expect(toPoolTerms(complete, context)).toMatchObject({
      title: "Lisbon villa",
      target: usdc(1200),
      mint,
      deadline: 4650,
    });
  });

  it("is not ready while a field is missing or unreadable", () => {
    expect(toPoolTerms({ ...complete, group: "" }, context)).toBeNull();
    expect(toPoolTerms({ ...complete, title: " " }, context)).toBeNull();
    expect(toPoolTerms({ ...complete, target: "0" }, context)).toBeNull();
    expect(
      toPoolTerms({ ...complete, target: "18446744073710" }, context),
    ).toBeNull();
    expect(toPoolTerms({ ...complete, recipient: "nope" }, context)).toBeNull();
  });
});
