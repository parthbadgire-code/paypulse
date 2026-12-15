import { count } from "@/lib/format";

/** Copy for groups: the list, one group, and joining it. */
export const groupCopy = {
  list: {
    title: "Groups",
    empty: {
      title: "No groups yet",
      body: "A group is the people you pay for things with. Make one, send them the link, then start a pool for each thing you pay for.",
    },
    disconnected: {
      title: "Connect a wallet",
      body: "Connect a wallet to see your groups.",
    },
  },
  create: {
    label: "New group",
    title: "New group",
    description:
      "Only people with the invite link can join, and only members can pay into its pools. Creating it costs about 0.0035 SOL for storage.",
    nameLabel: "What is the group called?",
    namePlaceholder: "e.g. Flat 4B",
    confirm: "Create group",
    success: "Group created. Send the invite link to your friends.",
  },
  invite: {
    label: "Invite friends",
    text: (name: string) => `Join “${name}” on PayPulse:`,
  },
  join: {
    label: (name: string) => `Join ${name}`,
    preview:
      "After you sign, you can open pools in this group and pay into them. Joining moves no USDC and costs about 0.0015 SOL for storage.",
    success: "You are in.",
  },
  closed:
    "Only members can open pools here or pay into them. Ask someone in the group for the invite link.",
  reset: {
    label: "Replace invite link",
    title: "Replace the invite link?",
    description:
      "The old link stops working for anyone who has not joined yet. Everyone already in the group stays.",
    confirm: "Replace link",
    dismiss: "Keep it",
    success: "New invite link ready. The old one no longer works.",
  },
  lede: "One group, as many pools as you need. Start a pool for each thing you pay for together.",
  people: {
    title: (members?: number) =>
      members === undefined ? "Members" : count(members, "member"),
    alone: "Only you so far. Send your friends the invite link.",
  },
  pools: {
    title: "Pools",
    first: "Start the first pool",
    another: "Start another pool",
    empty: {
      title: "What are you paying for first?",
      body: "Rent, a trip, a gift: each gets its own pool, with its own amount and deadline.",
    },
  },
} as const;
