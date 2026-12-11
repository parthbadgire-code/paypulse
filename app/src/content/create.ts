/** Copy for the create screen. */
export const createPool = {
  title: "Start a pool",
  lede: "A name and three terms, and they are final. Once the pool opens, nobody can change them.",
  fields: {
    title: {
      label: "What is it for?",
      help: "Everyone you share the link with sees this first.",
    },
    target: {
      label: "How much does the group need?",
      help: "The pool closes at exactly this amount. It cannot collect more.",
    },
    recipient: {
      label: "Who gets paid?",
      help: "The only wallet that can collect, and only when the pool is full. Check it twice.",
    },
    closes: {
      label: "When does it close?",
      help: "If the pool is not full by then, everyone takes their own money back.",
    },
  },
  beforeYouSign: {
    title: "Before you sign",
    facts: [
      "You never hold the money. Deposits go straight to a vault only the program can move.",
      "Opening a pool costs a small one-time storage amount in SOL. PayPulse takes no fee.",
      "You can remove the pool while nobody has paid in. After the first contribution it runs to the end.",
      "You get a link to share. Anyone with a wallet and USDC can pay in.",
    ],
  },
} as const;
