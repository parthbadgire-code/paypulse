import type { PublicKey } from "@solana/web3.js";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const DATE_TIME = new Intl.DateTimeFormat("en", {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const CLOCK_TIME = new Intl.DateTimeFormat("en", {
  hour: "numeric",
  minute: "2-digit",
});

/** "7xKp…3fQ9" */
export function shortAddress(address: PublicKey | string): string {
  const text = address.toString();
  return `${text.slice(0, 4)}…${text.slice(-4)}`;
}

/** "1 member", "3 members" */
export function count(amount: number, noun: string): string {
  return `${amount} ${noun}${amount === 1 ? "" : "s"}`;
}

/** A wallet as the person looking at it would call it: "You" or a short address. */
export function walletLabel(
  address: PublicKey,
  viewer: PublicKey | null,
): string {
  return viewer?.equals(address) ? "You" : shortAddress(address);
}

/** "Fri, Dec 12, 6:00 PM" */
export function formatDateTime(unixSeconds: number): string {
  return DATE_TIME.format(new Date(unixSeconds * 1000));
}

const DATE_TIME_UTC = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});

/** "Dec 12, 6:00 PM UTC", for places that cannot know the reader's time zone. */
export function formatDateTimeUtc(unixSeconds: number): string {
  return DATE_TIME_UTC.format(new Date(unixSeconds * 1000));
}

/** "6:00 PM" */
export function formatClockTime(unixSeconds: number): string {
  return CLOCK_TIME.format(new Date(unixSeconds * 1000));
}

/** The two largest units of a duration: "3d 4h", "2h 15m", "12m 30s", "45s". */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(seconds / DAY);
  const hours = Math.floor((seconds % DAY) / HOUR);
  const minutes = Math.floor((seconds % HOUR) / MINUTE);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds % MINUTE}s`;
  return `${seconds}s`;
}
