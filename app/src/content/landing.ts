import { usdc } from "@/lib/usdc";
import type { ExamplePool, ThreadStep } from "./thread";

/*
 * Every conversation on the landing page is an authored example, and is
 * labelled as one where it appears. None of these people or pools exist.
 */

export const hero = {
  title: "Nobody holds the money.",
  lede: "PayPulse collects a group payment in USDC on Solana without a treasurer. Until the pool closes, the money sits in a vault that only the program can move.",
  footnote: "No fee. You only pay Solana's network cost.",
};

export const villaPool: ExamplePool = {
  title: "Lisbon villa",
  target: usdc(1_200),
  recipient: "Villa host",
  deadline: "Fri, 6:00 PM",
};

/** How the hero conversation opens, whichever way the pool closes. */
const heroOpening: ThreadStep[] = [
  {
    id: "ask",
    kind: "message",
    author: "Dev",
    text: "Villa is 1,200 for the weekend. Who's collecting this time?",
  },
  {
    id: "answer",
    kind: "message",
    author: "Maya",
    side: "out",
    text: "Nobody. I made a pool. It pays the host directly, or we all get our money back on Friday.",
  },
  { id: "pool", kind: "pool", author: "Maya", side: "out" },
  { id: "sam", kind: "deposit", author: "Sam", amount: usdc(300) },
  { id: "dev", kind: "deposit", author: "Dev", amount: usdc(300) },
];

const heroSettled: ThreadStep[] = [
  ...heroOpening,
  { id: "priya", kind: "deposit", author: "Priya", amount: usdc(300) },
  {
    id: "maya",
    kind: "deposit",
    author: "Maya",
    side: "out",
    amount: usdc(300),
  },
  {
    id: "full",
    kind: "note",
    text: "The pool is full. The host can collect.",
    phase: "full",
  },
  {
    id: "paid",
    kind: "note",
    tone: "settled",
    text: "The host collected 1,200 USDC.",
    phase: "settled",
  },
];

const heroExpired: ThreadStep[] = [
  ...heroOpening,
  {
    id: "out",
    kind: "message",
    author: "Priya",
    text: "I can't make it this time, sorry.",
  },
  {
    id: "expired",
    kind: "note",
    tone: "expired",
    text: "Closed at 600 of 1,200 USDC.",
    phase: "expired",
  },
  { id: "sam-back", kind: "refund", author: "Sam", amount: usdc(300) },
  { id: "dev-back", kind: "refund", author: "Dev", amount: usdc(300) },
  { id: "even", kind: "note", text: "Everyone has their money back." },
];

/** The hero plays these in turn, so a visitor sees both ways a pool closes. */
export const heroThreads = [heroSettled, heroExpired];

/** The hero opens mid-conversation, with the opening already said. */
export const HERO_THREAD_START = heroOpening.length;

export const problem = {
  title: "Every group payment starts with one person holding everyone's money.",
  lede: "Someone offers their account, chases the stragglers and hopes it adds up. When one person drops out the plan stalls, and getting your share back becomes a favor you have to ask for.",
  chat: { title: "Ski trip", members: "6 people" },
  failures: [
    {
      title: "One person holds it all",
      body: "Everyone has to trust the organizer with the full amount, and the organizer carries the blame if anything goes wrong.",
    },
    {
      title: "Half-paid plans go nowhere",
      body: "Some people pay and some do not. The money sits in limbo while the group argues about what happens next.",
    },
    {
      title: "Refunds run on goodwill",
      body: "Getting your money back means asking for it, waiting for it, and sometimes never seeing it.",
    },
  ],
};

export const problemThread: ThreadStep[] = [
  {
    id: "sent",
    kind: "message",
    author: "You",
    side: "out",
    text: "Sent you my 300 for the cabin.",
    meta: "Read",
  },
  {
    id: "booked",
    kind: "message",
    author: "You",
    side: "out",
    text: "Did everyone pay? Are we booked?",
    meta: "Read",
  },
  {
    id: "chase",
    kind: "message",
    author: "Rob",
    text: "Two people still haven't. I'll chase them.",
  },
  {
    id: "refund",
    kind: "message",
    author: "You",
    side: "out",
    text: "It's been three weeks. Can I just get my 300 back?",
    meta: "Delivered",
  },
];

export const howItWorks = {
  title: "Set the terms once. The pool does the rest.",
  steps: [
    {
      when: "Monday, 9:02 AM",
      title: "Open a pool",
      body: "Make a group for the people paying, and open a pool in it. Name it, then choose the amount, the deadline and the wallet that gets paid. Once the pool is open nobody can change them, including you.",
      thread: [{ id: "pool", kind: "pool", author: "Maya", side: "out" }],
    },
    {
      when: "Monday to Friday",
      title: "Everyone puts in their share",
      body: "Each person pays from their own wallet into a vault that only the program can move. A payment can never push the pool past its target, so it always ends on the exact amount.",
      thread: [
        { id: "sam", kind: "deposit", author: "Sam", amount: usdc(300) },
        { id: "dev", kind: "deposit", author: "Dev", amount: usdc(300) },
        { id: "priya", kind: "deposit", author: "Priya", amount: usdc(300) },
      ],
    },
  ] satisfies {
    when: string;
    title: string;
    body: string;
    thread: ThreadStep[];
  }[],
  endings: {
    settled: {
      title: "The pool fills",
      body: "The recipient collects the full amount in one transaction. It is all of it or none of it. There is no partial payout.",
      earlierShares: [usdc(300), usdc(300), usdc(300)],
      thread: [
        { id: "pool", kind: "pool", author: "Maya", side: "out" },
        {
          id: "maya",
          kind: "deposit",
          author: "Maya",
          side: "out",
          amount: usdc(300),
        },
        {
          id: "paid",
          kind: "note",
          tone: "settled",
          text: "The host collected 1,200 USDC.",
          phase: "settled",
        },
      ] satisfies ThreadStep[],
    },
    expired: {
      title: "The deadline comes first",
      body: "Anyone can mark the pool expired. Then every deposit goes straight from the vault back to the wallet it came from. Anyone can send the refunds, and nobody can redirect them.",
      earlierShares: [usdc(300), usdc(300), usdc(300)],
      thread: [
        { id: "pool", kind: "pool", author: "Maya", side: "out" },
        {
          id: "expired",
          kind: "note",
          tone: "expired",
          text: "Closed at 900 of 1,200 USDC.",
          phase: "expired",
        },
        { id: "sam", kind: "refund", author: "Sam", amount: usdc(300) },
        { id: "dev", kind: "refund", author: "Dev", amount: usdc(300) },
      ] satisfies ThreadStep[],
    },
  },
};

export const guarantee = {
  title: "Two ways out of the vault. There is no third.",
  lede: "Deposits sit in an account that only the program can move, and the program knows exactly two moves.",
  facts: [
    {
      term: "No admin key",
      detail:
        "Nobody at PayPulse and nobody in your group can move, pause or redirect a pool.",
    },
    {
      term: "No fee",
      detail:
        "The program takes nothing. You pay Solana's network cost and a small storage deposit the first time you use a pool. A refund returns that deposit too.",
    },
    {
      term: "Fixed terms",
      detail:
        "Target, deadline and recipient are locked the moment the pool opens.",
    },
    {
      term: "In the open",
      detail:
        "Every deposit, payout and refund is a public transaction anyone can check.",
    },
  ],
  limits: {
    title: "What it does not do",
    items: [
      "It cannot change the recipient. If they never collect a full pool, refunds only open 7 days after the deadline, so choose the recipient with care.",
      "Nothing happens by itself. Collecting, expiring and refunding each need someone to sign with their wallet. Anyone in the group can sign the last two.",
      "It is not live with real money. The program is unaudited and runs on test networks.",
    ],
  },
};

export const audiences = {
  title: "For any group that pays together.",
  chats: [
    {
      id: "friends",
      kind: "Friends",
      title: "Lisbon in May",
      preview: "Maya: I made a pool.",
      pool: villaPool,
      thread: [
        {
          id: "why",
          kind: "message",
          author: "Maya",
          side: "out",
          text: "Host wants the full 1,200 by Friday. Pool's below. If we don't make it, you get yours back.",
        },
        { id: "pool", kind: "pool", author: "Maya", side: "out" },
        { id: "sam", kind: "deposit", author: "Sam", amount: usdc(300) },
        { id: "dev", kind: "deposit", author: "Dev", amount: usdc(300) },
      ],
    },
    {
      id: "communities",
      kind: "Communities",
      title: "Keycap group buy",
      preview: "Ines: 40 sets or the order is off.",
      pool: {
        title: "Dusk keycaps, 40 sets",
        target: usdc(3_400),
        recipient: "Keycap maker",
        deadline: "Sun, 11:59 PM",
      },
      thread: [
        {
          id: "why",
          kind: "message",
          author: "Ines",
          text: "40 sets or the order is off. You don't know me and you don't have to. Miss the target and the pool pays you back.",
        },
        { id: "pool", kind: "pool", author: "Ines" },
        { id: "kofi", kind: "deposit", author: "Kofi", amount: usdc(850) },
        {
          id: "you",
          kind: "deposit",
          author: "You",
          side: "out",
          amount: usdc(85),
        },
      ],
    },
    {
      id: "teams",
      kind: "Teams",
      title: "Studio rent, March",
      preview: "Tomas: Landlord wants it in one payment.",
      pool: {
        title: "March rent",
        target: usdc(2_750),
        recipient: "Landlord",
        deadline: "Mar 1, 9:00 AM",
      },
      thread: [
        {
          id: "why",
          kind: "message",
          author: "Tomas",
          text: "Landlord wants the 2,750 in one payment. Five desks, 550 each, into the pool by the 1st.",
        },
        { id: "pool", kind: "pool", author: "Tomas" },
        { id: "lena", kind: "deposit", author: "Lena", amount: usdc(550) },
        {
          id: "you",
          kind: "deposit",
          author: "You",
          side: "out",
          amount: usdc(550),
        },
        { id: "aki", kind: "deposit", author: "Aki", amount: usdc(550) },
      ],
    },
  ] satisfies {
    id: string;
    kind: string;
    title: string;
    preview: string;
    pool: ExamplePool;
    thread: ThreadStep[];
  }[],
};

export const faq = {
  title: "Questions people ask before they pay.",
  items: [
    {
      question: "Who can take money out of a pool?",
      answer:
        "Only two things can happen. The recipient named when the pool was created can collect the full amount once the pool is full. Or, once the pool has expired, each deposit goes back to the wallet that paid it. Anyone can send those refunds, but nobody can redirect them. The organizer has no special access.",
    },
    {
      question: "Who can see my pool and pay into it?",
      answer:
        "Every pool belongs to a group, and the program refuses a payment from anyone outside it. People join with the group's invite link, which whoever created the group can replace at any time. It is not secret: like everything on Solana, a pool and its payments can be looked up on a block explorer.",
    },
    {
      question: "What happens if the pool is not full by the deadline?",
      answer:
        "Contributions stop. Anyone can then mark the pool expired, which opens refunds. Each contributor can take their own deposit back in full, or one person can send everyone's at once.",
    },
    {
      question: "What if it fills before the deadline?",
      answer:
        "The recipient can collect straight away, and nobody else can close a full pool. Only if it is still uncollected 7 days after the deadline can it be expired and refunded, so the money is never stuck.",
    },
    {
      question: "Can I put in more than my share?",
      answer:
        "You can contribute as many times as you like, up to the amount the pool still needs. A payment that would overfill the pool is rejected. The smallest contribution is 1 USDC.",
    },
    {
      question: "Can the organizer change the recipient or the amount?",
      answer: "No. The terms are fixed when the pool is created.",
    },
    {
      question: "Can the organizer cancel a pool?",
      answer:
        "Only while nobody has paid in, and a cancelled pool stays cancelled: its link can never be pointed at a different recipient or amount. From the first contribution on, the pool runs to one of its two endings.",
    },
    {
      question: "Can we chat in a pool?",
      answer:
        "No. The thread shows what happened on-chain: who paid in, and the note they attached to their payment. To say something, add a note when you pay.",
    },
    {
      question: "Does PayPulse charge anything?",
      answer:
        "No. The only costs are Solana's network fee and a small one-time storage deposit when you open a pool or contribute to one for the first time. A refund returns the contributor's deposit with it, and after a payout each contributor can take theirs back.",
    },
    {
      question: "Which wallets and tokens work?",
      answer:
        "Any Solana wallet, such as Phantom or Solflare. Pools are in USDC only: the program refuses any other token.",
    },
    {
      question: "Is this live with real money?",
      answer:
        "Not yet. PayPulse is a capstone project built at Turbin3. It runs on Solana test networks with test funds, and the program has not been audited.",
    },
  ],
};

export const closing = {
  title: "Start the pool before someone offers to hold the money.",
  lede: "It takes a group, a name, a target, a deadline and the wallet that should be paid.",
};
