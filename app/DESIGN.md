---
name: PayPulse
description: Group payments where nobody holds the money, drawn as a group chat.
colors:
  lilac: "#c7beff"
  ink: "#17132b"
  coral: "#ff5436"
  green: "#00c389"
  amber: "#ffc53d"
  paper: "#ffffff"
  mist: "#ece8ff"
  ink-soft: "#37305c"
  error: "#8a1410"
typography:
  display:
    fontFamily: "Gabarito, Onest, sans-serif"
    fontSize: "clamp(3.25rem, 8.2vw, 6rem)"
    fontWeight: 900
    lineHeight: 0.92
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Gabarito, Onest, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Gabarito, Onest, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
  amount:
    fontFamily: "Gabarito, Onest, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
  message:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.375
  label:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.25
rounded:
  tail: "6px"
  bubble: "24px"
  card: "32px"
  panel: "40px"
  pill: "9999px"
spacing:
  bubble-gap: "8px"
  card-pad: "20px"
  page-x: "24px"
  section-y: "112px"
components:
  button-primary:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 16px"
  button-secondary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 16px"
  bubble-in:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.bubble}"
    padding: "10px 16px"
  bubble-out:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.bubble}"
    padding: "10px 16px"
  pool-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "20px"
  system-note:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "6px 16px"
  input-group:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "48px"
---

# Design System: PayPulse

## Overview

**Creative North Star: "The Group Chat"**

PayPulse looks like the place where group payments already get arranged: a
conversation. Money moves as message bubbles, the pool is a card pinned in the
thread, and the one rule that matters stays pinned under the header on every
screen. The interface is flat, round and bright, with heavy friendly type on a
lilac field.

The page itself reports the outcome. When the pool on screen is paid out the
whole field turns green; when it expires the field turns amber. Nothing else in
the system is allowed to use those two colors for decoration.

**Key Characteristics:**

- One lilac field, ink type, white and ink bubbles. Coral is the only action
  color.
- Everything is a pill or a bubble. There are no square corners and no shadows.
- The same pool card appears on the landing page, the create form, the pool
  page and in every example thread.
- Every action says what the signature will do before the wallet opens.
- All motion lands on one shared tempo of 0.6 seconds.

## Colors

A saturated pastel field with near-black ink, and three signal colors that each
mean exactly one thing.

### Primary

- **Signal Coral** (`coral`): the action color. Primary buttons and the dot in the
  wordmark. Text on coral is ink,
  never white.

### Secondary

- **Paid-out Green** (`green`): a pool that was settled. Status badge, filled
  progress segments and the page field once a pool pays out.
- **Expired Amber** (`amber`): a pool that missed its deadline. Status badge
  and the page field once a pool expires.

### Neutral

- **Chat Lilac** (`lilac`): the page field on every screen.
- **Ink** (`ink`): all text, outgoing bubbles, secondary buttons, system notes
  and the footer.
- **Paper** (`paper`): incoming bubbles, the pool card, the header pill and
  form panels.
- **Mist** (`mist`): quiet surfaces on paper, such as the composer's input
  well and the empty progress track.
- **Soft Ink** (`ink-soft`): secondary text. It keeps 4.5:1 on lilac, mist and
  paper.
- **Error Red** (`error`): validation text only. Dark enough to read on lilac.

### Named Rules

**The One Action Rule.** Coral marks the thing to press next and nothing else.
A screen has one coral button.

**The Outcome Rule.** Green and amber are reserved for pool outcomes. When the
outcome applies to the whole screen, the field changes color
(`body[data-field]`), not just a badge.

## Typography

**Display Font:** Gabarito (with Onest, sans-serif)
**Body Font:** Onest (with ui-sans-serif, system-ui, sans-serif)

**Character:** Gabarito is round, heavy and a little loud, like a sticker in a
chat. Onest is plain and open so that amounts, addresses and long explanations
stay easy to read beside it.

### Hierarchy

- **Display** (900, clamp 3.25rem to 6rem, 0.92): the landing headline only.
- **Headline** (800, 2.25rem to 3rem, 1.0, -0.03em): section and page titles.
- **Title** (700, 1.125rem to 1.25rem): step names, pool titles, card headings.
- **Amount** (800, 1.875rem to 2.25rem, tabular figures): the collected amount
  on a pool card and money bubbles.
- **Body** (400, 1.125rem, 1.625): landing copy, capped near 44 to 60
  characters per line.
- **Message** (400, 0.9375rem, 1.375): text inside bubbles.
- **Label** (600, 0.875rem): buttons, badges, field labels and meta lines.

### Named Rules

**The Tabular Money Rule.** Every amount and countdown uses tabular figures
(the `amount` utility) so numbers do not shift while they count.

## Layout

Landing sections sit in a `max-w-6xl` container with 24px side padding (40px
from `lg`) and 80px of vertical padding per section (112px from `md`). Two-column sections put the words
on the left and a thread on the right, and collapse to one column below `lg`;
grid children carry `min-w-0` so a thread can never push the page wider than
the screen.

App screens are single narrow columns, like a chat: the pool page and pools
list are centered at reading width, and the create form is a form column with
a live preview card beside it from `lg`. The header is a white pill that
sticks to the top from `sm`, with the pinned rule directly beneath it.

Inside a thread, bubbles are 8px apart, incoming on the left and your own on
the right, each with a 32px avatar at its tail.

## Elevation & Depth

The system is flat. There are no shadows anywhere. Depth comes from color
alone: paper on lilac, ink on paper, and a full-bleed paper panel that rounds
into the lilac field for the guarantee section.

### Named Rules

**The No Shadow Rule.** A surface is separated by its fill, never by a shadow
or a gradient.

## Shapes

Everything is round. Controls, badges, notes, the header and inputs are full
pills. Bubbles use a 24px radius with one tight 6px corner that points at the
sender. Cards use 32px, and large landing panels use 40px. Borders are rare: a
hairline ink border at 14 to 28 percent appears only on outline buttons and
input wells.

## Components

### Buttons

- **Shape:** full pill, 40px tall (48px for the landing call to action).
- **Primary:** coral fill, ink label, weight 600. Hover darkens the coral by
  mixing in 12 percent ink.
- **Secondary:** ink fill, paper label. Used for the wallet button and "Copy
  link".
- **Outline / Ghost:** transparent with an ink hairline or no border; hover
  adds an 8 percent ink wash.
- **Focus:** 3px ink ring at 50 percent. **Loading:** a spinner replaces the
  leading icon and the button is disabled.

### Bubbles

- **Incoming:** paper fill, ink text, tight bottom-left corner.
- **Outgoing:** ink fill, paper text, tight bottom-right corner.
- **Money bubble:** the amount in the display face followed by a quiet
  "into the pool". It never wraps mid-amount.
- **Note:** what a contributor wrote with a deposit is an ordinary bubble
  directly above its money bubble, under the same sender.
- **Motion:** bubbles arrive on a spring (stiffness 420, damping 30), one per
  beat.

### Pool card

The signature component. Paper, 32px radius, 20px padding. Top row: status
badge and time left. Then the pool title, the collected amount over the
target, a segmented progress bar with one segment per contribution, and a
two-column "Pays / Closes" footer. Status badge is ink while collecting, green
when paid out and amber when expired.

### System notes and the pinned rule

Centered pills that speak for the program rather than a person. Quiet notes
are a translucent ink wash on the field; outcome notes and the pinned rule are
solid ink with paper text.

### Inputs

Paper wells with an ink hairline: a 48px pill when the field carries a unit or
an inline button (units, "Use mine", "Max" and the submit button sit inside
the same pill), and a 20px-radius field for plain text. A well that sits on a
paper panel, such as the contribution composer, uses mist instead. Errors set the border and helper text to
error red; the message says what to do next.

### Confirmations

Signing is the confirmation for anything that moves money, so those actions
say what they will do in the composer and need no dialog. Cancelling a pool is
the one action that asks first: an alert dialog with a quiet "Keep it" and a
red-tinted "Cancel pool".

### Link preview

A shared pool link draws the pool card on the lilac field at 1200 by 630: the
wordmark above, the pinned rule below, the bar green or amber once the pool
has ended. Dates are in UTC, because the image cannot know who is looking.

### Navigation

A paper pill containing the wordmark, two text links, one coral "Start a pool"
button and the ink wallet button. On small screens the links fold into a menu
button beside the wallet button. The pinned rule stays stuck to the top at
every size; the bar stays with it from `sm`.

## Do's and Don'ts

### Do:

- **Do** show money as a bubble in a thread and the program's actions as
  system notes.
- **Do** reuse the pool card as it is wherever a pool is shown.
- **Do** time new motion in multiples or fractions of the 0.6s beat with the
  shared ease `cubic-bezier(0.16, 1, 0.3, 1)`, and respect reduced motion.
- **Do** put the consequence of a signature in plain words next to the button
  that asks for it.
- **Do** label example conversations as examples.

### Don't:

- **Don't** add shadows, gradients or glass effects.
- **Don't** use coral for anything that cannot be pressed, or green and amber
  for anything except pool outcomes.
- **Don't** put white text on coral, green or amber; use ink.
- **Don't** introduce a second theme. The app has one, and `dark:` utilities
  are deliberately inert.
- **Don't** use square corners.
