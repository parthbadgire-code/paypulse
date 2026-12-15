export const site = {
  name: "PayPulse",
  /** Where the app is served, so shared links can point at their preview image. */
  url: process.env.NEXT_PUBLIC_SITE_URL,
  title: "PayPulse: group payments where nobody holds the money",
  description:
    "Pool USDC toward a shared payment on Solana. Fill the pool and the recipient gets all of it. Miss the deadline and everyone takes their own money back.",
  /** The whole product in one line, pinned on every page. */
  rule: "Full pool, the recipient gets paid. Missed deadline, everyone takes their money back.",
} as const;

export const routes = {
  home: "/",
  howItWorks: "/#how-it-works",
  pools: "/pools",
  groups: "/groups",
  group: (address: string) => `/group/${address}`,
  create: "/create",
  createIn: (group: string) => `/create?group=${group}`,
  pool: (address: string) => `/pool/${address}`,
} as const;

export const navigation = [
  { label: "How it works", href: routes.howItWorks },
  { label: "Groups", href: routes.groups },
  { label: "Pools", href: routes.pools },
] as const;
