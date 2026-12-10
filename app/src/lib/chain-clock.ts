import { type Connection, SYSVAR_CLOCK_PUBKEY } from "@solana/web3.js";

/** Byte offset of `unix_timestamp` in the Clock sysvar. */
const UNIX_TIMESTAMP_OFFSET = 32;

/**
 * Seconds the validator's clock is ahead of this device's clock.
 *
 * Deadlines are checked against the validator's clock, which drifts on devnet
 * and can be moved on a local validator, so the app never compares a deadline
 * with `Date.now()` directly.
 */
export async function fetchClockOffset(
  connection: Connection,
): Promise<number> {
  const clock = await connection.getAccountInfo(SYSVAR_CLOCK_PUBKEY);
  if (!clock) return 0;

  const chainSeconds = Number(clock.data.readBigInt64LE(UNIX_TIMESTAMP_OFFSET));
  return chainSeconds - deviceSeconds();
}

export function deviceSeconds(): number {
  return Math.floor(Date.now() / 1000);
}
