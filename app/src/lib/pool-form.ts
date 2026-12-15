import type { PublicKey } from "@solana/web3.js";
import { parseAddress } from "./address";
import { MAX_GROUP_NAME_BYTES } from "./program/group";
import type { PoolTerms } from "./program/instructions";
import {
  MAX_NOTE_BYTES,
  MAX_TITLE_BYTES,
  MIN_CONTRIBUTION,
} from "./program/pool";
import { formatUsdc, parseUsdc } from "./usdc";

const HOUR = 60 * 60;
/** Largest base-unit amount an on-chain `u64` field can store. */
export const MAX_U64 = (1n << 64n) - 1n;

/** Ways to say when a pool closes. `custom` reads the date and time field. */
export const CLOSING_CHOICES = [
  { value: "hour", label: "In 1 hour", seconds: HOUR },
  { value: "day", label: "In 1 day", seconds: 24 * HOUR },
  { value: "week", label: "In 1 week", seconds: 7 * 24 * HOUR },
  { value: "custom", label: "Pick a time", seconds: null },
] as const;

export type ClosingChoice = (typeof CLOSING_CHOICES)[number]["value"];

export interface PoolFormValues {
  /** Address of the group the pool is for. */
  group: string;
  title: string;
  target: string;
  recipient: string;
  closes: ClosingChoice;
  /** Value of a `datetime-local` input, in this device's time zone. */
  customTime: string;
}

/**
 * When the pool closes, as this device's clock would show it (unix seconds).
 * Null while the custom time is empty or unreadable.
 */
export function closingTime(
  values: Pick<PoolFormValues, "closes" | "customTime">,
  deviceNow: number,
): number | null {
  const choice = CLOSING_CHOICES.find((entry) => entry.value === values.closes);
  if (choice?.seconds) return deviceNow + choice.seconds;

  const picked = Date.parse(values.customTime);
  return Number.isNaN(picked) ? null : Math.floor(picked / 1000);
}

export const EMPTY_POOL_FORM: PoolFormValues = {
  group: "",
  title: "",
  target: "",
  recipient: "",
  closes: "day",
  customTime: "",
};

/**
 * The terms the program is asked to lock in, or null while the form is not
 * complete. The deadline moves from this device's clock to the validator's.
 */
export function toPoolTerms(
  values: PoolFormValues,
  context: { mint: PublicKey; deviceNow: number; clockOffset: number },
): PoolTerms | null {
  const group = parseAddress(values.group);
  const target = parseUsdc(values.target);
  const recipient = parseAddress(values.recipient);
  const closes = closingTime(values, context.deviceNow);
  const title = values.title.trim();
  if (!group || !title || !recipient || closes === null) return null;
  if (!target || target > MAX_U64) return null;

  return {
    group,
    title,
    target,
    recipient,
    mint: context.mint,
    deadline: closes + context.clockOffset,
  };
}

/* Each validator returns true, or the sentence to show under the field. */

export function validateGroup(text: string): true | string {
  return parseAddress(text) ? true : "Pick the group this pool is for.";
}

export function validateGroupName(text: string): true | string {
  const name = text.trim();
  if (!name) return "Give the group a name.";
  return byteLength(name) > MAX_GROUP_NAME_BYTES
    ? "That name is too long. Shorten it a little."
    : true;
}

export function validateTitle(text: string): true | string {
  const title = text.trim();
  if (!title) return "Give the pool a title so people know what it is for.";
  if (byteLength(title) > MAX_TITLE_BYTES) {
    return "That title is too long. Shorten it a little.";
  }
  return true;
}

export function validateNote(text: string): true | string {
  return byteLength(text.trim()) > MAX_NOTE_BYTES
    ? "That note is too long. Shorten it a little."
    : true;
}

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function validateTarget(text: string): true | string {
  const amount = parseUsdc(text);
  if (amount === null || amount === 0n) {
    return "Enter an amount above zero, such as 1200 or 49.50.";
  }
  if (amount > MAX_U64) {
    return "That amount is too large for a pool.";
  }
  return true;
}

export function validateRecipient(text: string): true | string {
  return parseAddress(text) ? true : "Enter a valid Solana wallet address.";
}

export function validateCustomTime(
  text: string,
  values: PoolFormValues,
): true | string {
  if (values.closes !== "custom") return true;
  const picked = Date.parse(text);
  if (Number.isNaN(picked)) return "Pick a date and time.";
  return picked > Date.now() ? true : "Pick a time in the future.";
}

export function validateContribution(
  text: string,
  limits: { remaining: bigint; balance: bigint },
): true | string {
  const amount = parseUsdc(text);
  if (amount === null || amount === 0n) return "Enter an amount above zero.";
  if (amount > limits.remaining) {
    return `The pool only needs ${formatUsdc(limits.remaining)} USDC more.`;
  }
  if (amount > limits.balance) {
    return `This wallet holds ${formatUsdc(limits.balance)} USDC.`;
  }
  if (amount < MIN_CONTRIBUTION && amount !== limits.remaining) {
    return limits.remaining < MIN_CONTRIBUTION
      ? `Put in the last ${formatUsdc(limits.remaining)} USDC exactly.`
      : "The smallest contribution is 1 USDC.";
  }
  return true;
}
