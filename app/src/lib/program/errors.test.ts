import { AnchorError } from "@coral-xyz/anchor";
import { describe, expect, it } from "vitest";
import { describeError } from "./errors";
import idl from "./idl/paypulse.json";

const RAW = "the program's own wording";

function programError(code: string): AnchorError {
  return new AnchorError({ code, number: 0 }, RAW, [], []);
}

describe("describeError", () => {
  it.each(idl.errors.map((error) => error.name))(
    "has its own sentence for %s",
    (code) => {
      expect(describeError(programError(code))).not.toBe(RAW);
    },
  );

  it("tells a wallet without a membership account how to get in", () => {
    const missing = programError("AccountNotInitialized");
    missing.error.origin = "membership";

    expect(describeError(missing)).toContain("invite link");
    expect(describeError(programError("AccountNotInitialized"))).toContain(
      "refund",
    );
  });

  it("falls back to the program's wording for a code it does not know", () => {
    expect(describeError(programError("SomethingNew"))).toBe(RAW);
  });

  it("recognises a request the person turned down in their wallet", () => {
    expect(describeError(new Error("User rejected the request."))).toContain(
      "cancelled",
    );
  });

  it("recognises a wallet without SOL for the fee", () => {
    expect(
      describeError(
        new Error("Attempt to debit an account but found no record"),
      ),
    ).toContain("SOL");
  });

  it("says nothing was moved when it cannot tell what went wrong", () => {
    expect(describeError("boom")).toContain("Nothing was moved");
  });
});
