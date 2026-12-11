import { SYSVAR_CLOCK_PUBKEY } from "@solana/web3.js";
import { connection } from "./env";

const UNIX_TIMESTAMP_OFFSET = 32;
const POLL_INTERVAL_MS = 200;
const POLL_ATTEMPTS = 50;

export const HOUR = 60 * 60;
export const DAY = 24 * HOUR;

/** The validator's unix time in seconds, which is what the program reads from `Clock`. */
export async function chainTime(): Promise<number> {
  const clock = await connection.getAccountInfo(SYSVAR_CLOCK_PUBKEY);
  if (!clock) throw new Error("Clock sysvar not found");
  return Number(clock.data.readBigInt64LE(UNIX_TIMESTAMP_OFFSET));
}

/**
 * Moves the validator's clock forward to `unixSeconds` using surfpool's
 * `surfnet_timeTravel` cheatcode, and returns once the program can see it.
 */
export async function travelTo(unixSeconds: number): Promise<void> {
  const response = await fetch(connection.rpcEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "surfnet_timeTravel",
      params: [{ absoluteTimestamp: unixSeconds * 1000 }],
    }),
  });

  const body = (await response.json()) as { error?: unknown };
  if (body.error) {
    throw new Error(
      `surfnet_timeTravel failed (is the validator surfpool?): ${JSON.stringify(body.error)}`,
    );
  }

  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt++) {
    if ((await chainTime()) >= unixSeconds) return;
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  throw new Error(`Validator clock did not reach ${unixSeconds}`);
}
