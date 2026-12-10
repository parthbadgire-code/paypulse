---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: []
---

# PayPulse web app: landing and pool flows

Scope: the whole frontend in `app/`. Landing page is Persuade; pools list, create and pool pages are Operate inside the same world.

Audience and job: wallet-holding people collecting money as a group. They must understand the all-or-nothing rule in one line, then create, fund, settle or refund a pool without help. Contributors arrive from a shared pool link.

Proof on hand: the program's rules, its ID, its test suite. No customers, numbers or audits. Example conversations are authored and labelled as examples.

Constraints: Next.js, Tailwind, shadcn/ui, Lenis, motion. Must run against localnet (Surfpool) and devnet from one env switch. Text wordmark only.

## Direction contract

THESIS: The page is the group chat PayPulse replaces. Someone asks who is holding the money and a pool dropped into the thread answers it. Refuses the dark crypto hero with a centered headline and three feature cards.

OWN-WORLD: Lilac field (#C7BEFF) owns the page; ink (#17132B) type; white incoming bubbles, ink outgoing bubbles, one tight tail corner; coral (#FF5436) is the only action color; green (#00C389) means settled, amber (#FFC53D) means expired. Flat, no borders or shadows on bubbles. System notes are centered pills. Controls are composer bars and round send buttons. Everything moves on one shared beat.

STORY: Collecting money in a chat means trusting whoever holds it. Here nobody holds it: the target is met and the recipient gets all of it, or the deadline passes and each person takes their own money back. Start a pool.

FIRST VIEWPORT: Left half, the headline "Nobody holds the money." at display size, two sentences, a coral Start a pool button and a quiet How it works link. Right half, one oversized thread mid-conversation, bottom-anchored, a pool message as the newest bubble with its progress filling as contributions arrive on the beat. The rule sits pinned in a bar under the header.

FORM: The Group Chat, candidate 6 of 7 on the grounded list. Seed key 2a449dc5. Signature interaction: the thread plays itself, typing dots then a bubble on each beat, the pool fills, and the whole field turns green on settle or amber on expiry. Raises carried: contributions re-divide the pool bar and settling is one-shot; every action previews where the money goes before signing; one fixed pool label on every screen; the rule stays pinned; the surface changes color with pool state.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
