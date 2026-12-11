import { describe, expect, it } from "vitest";
import { openInWalletUrl, walletApps } from "./app-links";

const page = {
  href: "https://paypulse.example/pool/abc?from=chat",
  origin: "https://paypulse.example",
};

describe("openInWalletUrl", () => {
  it.each(walletApps)("opens the page inside $name", ({ browse }) => {
    const link = new URL(openInWalletUrl(browse, page));

    expect(link.href.startsWith(`${browse}/`)).toBe(true);
    expect(decodeURIComponent(link.pathname.split("/").at(-1)!)).toBe(
      page.href,
    );
    expect(link.searchParams.get("ref")).toBe(page.origin);
  });

  it("encodes the page so its own query cannot leak into the link's", () => {
    const link = openInWalletUrl(walletApps[0].browse, page);

    expect(link).not.toContain("?from=chat");
    expect(link.split("?")).toHaveLength(2);
  });
});
