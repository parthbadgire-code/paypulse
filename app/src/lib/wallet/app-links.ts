/**
 * Wallet apps that can open a web page in their own browser, where the wallet
 * is available to it. Each takes the page and the requesting site, URL-encoded.
 */
export const walletApps = [
  { name: "Phantom", browse: "https://phantom.com/ul/browse" },
  { name: "Solflare", browse: "https://solflare.com/ul/v1/browse" },
] as const;

/** The link that opens `page` inside the wallet app. */
export function openInWalletUrl(
  browse: string,
  page: { href: string; origin: string },
): string {
  return `${browse}/${encodeURIComponent(page.href)}?ref=${encodeURIComponent(page.origin)}`;
}
