import { EventParser } from "@coral-xyz/anchor";
import { connection, program } from "./env";

const POLL_INTERVAL_MS = 200;
const POLL_ATTEMPTS = 50;

/** The events the program emitted in the transaction `signature`. */
export async function eventsOf(signature: string) {
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt++) {
    const tx = await connection.getTransaction(signature, {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    });
    if (tx) {
      const parser = new EventParser(program.programId, program.coder);
      return [...parser.parseLogs(tx.meta?.logMessages ?? [])];
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  throw new Error(`Transaction ${signature} was not confirmed`);
}
