import { Keypair } from "@solana/web3.js";
import { describe, expect, it } from "vitest";
import { readInvite, withInvite } from "./invite";

const PAGE = "https://paypulse.example/group/abc";

describe("invite links", () => {
  it("carry the key to whoever opens them", () => {
    const invite = Keypair.generate();
    const link = new URL(withInvite(PAGE, invite));

    expect(readInvite(link.hash)?.publicKey.equals(invite.publicKey)).toBe(
      true,
    );
  });

  it("keep the key out of what is sent to the server", () => {
    const link = new URL(withInvite(PAGE, Keypair.generate()));

    expect(link.origin + link.pathname + link.search).toBe(PAGE);
  });

  it.each(["", "#how-it-works", "#invite=", "#invite=0OIl", "#invite=abc"])(
    "ignores %j",
    (hash) => {
      expect(readInvite(hash)).toBeNull();
    },
  );
});
