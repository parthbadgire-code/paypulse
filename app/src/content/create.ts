/** Copy for the create screen. */
export const createPool = {
  title: "Start a pool",
  titleIn: (group: string) => `New pool for ${group}`,
  lede: "A pool collects for one thing. The amount, the deadline and who gets paid are fixed once it opens.",
  otherGroup: "Pick another group",
  disconnected: {
    title: "Connect a wallet first",
    body: "Your wallet opens the pool. It never holds the group's money.",
  },
  noGroups: {
    title: "First, who is paying?",
    body: "Make a group for those people. You do this once, then open as many pools in it as you like.",
  },
  fields: {
    group: {
      label: "Who is paying?",
      help: "Everyone in the group can pay in, and nobody else.",
    },
    title: {
      label: "What is it for?",
    },
    target: {
      label: "How much does the group need?",
      help: "The total, not each person's share. The pool stops at exactly this amount.",
    },
    recipient: {
      label: "Who gets paid?",
      help: "The landlord, the venue, or you. Only this wallet can collect, so check it twice.",
    },
    closes: {
      label: "When does it close?",
      help: "If the pool is not full by then, everyone takes their own money back.",
    },
  },
  beforeYouSign: {
    title: "Before you sign",
    facts: [
      "You can cancel the pool until someone pays in. After that it runs to the end.",
      "Opening it costs a little SOL for storage. PayPulse takes no fee.",
      "You get a link to send to the group.",
    ],
  },
} as const;
