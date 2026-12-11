import { EventParser, type IdlEvents } from "@coral-xyz/anchor";
import type { PublicKey } from "@solana/web3.js";
import type { PaypulseProgram } from "./client";
import type { Paypulse } from "./idl/paypulse";

type Events = IdlEvents<Paypulse>;
type EventName = keyof Events;

/** One thing that happened to a pool, read back from the program's events. */
export type PoolEvent =
  | { kind: "created"; actor: PublicKey }
  | { kind: "contributed"; actor: PublicKey; amount: bigint; note: string }
  | { kind: "settled"; actor: PublicKey; amount: bigint }
  | { kind: "expired" }
  | { kind: "refunded"; actor: PublicKey; amount: bigint }
  | { kind: "cancelled"; actor: PublicKey };

export type PoolActivity = PoolEvent & {
  signature: string;
  /** Unix seconds, or null when the validator does not report a block time. */
  time: number | null;
};

/** Most pools finish well inside this many transactions. */
const SIGNATURE_LIMIT = 200;

/** A pool's history, oldest first. */
export async function fetchPoolActivity(
  program: PaypulseProgram,
  pool: PublicKey,
): Promise<PoolActivity[]> {
  const { connection } = program.provider;
  const signatures = await connection.getSignaturesForAddress(pool, {
    limit: SIGNATURE_LIMIT,
  });
  const succeeded = signatures.filter((entry) => entry.err === null).reverse();

  const transactions = await Promise.all(
    succeeded.map((entry) =>
      connection.getTransaction(entry.signature, {
        maxSupportedTransactionVersion: 0,
      }),
    ),
  );

  const parser = new EventParser(program.programId, program.coder);
  return transactions.flatMap((transaction, index) => {
    const logs = transaction?.meta?.logMessages;
    if (!logs) return [];

    const { signature } = succeeded[index];
    const time = transaction.blockTime ?? null;
    return [...parser.parseLogs(logs)]
      .filter((event) => (event.data.pool as PublicKey).equals(pool))
      .map((event) => ({
        ...toPoolEvent(event.name as EventName, event.data),
        signature,
        time,
      }));
  });
}

function toPoolEvent(name: EventName, data: unknown): PoolEvent {
  switch (name) {
    case "poolCreated": {
      const { organizer } = data as Events["poolCreated"];
      return { kind: "created", actor: organizer };
    }
    case "contributionMade": {
      const { contributor, amount, note } = data as Events["contributionMade"];
      return {
        kind: "contributed",
        actor: contributor,
        amount: toBigInt(amount),
        note,
      };
    }
    case "poolSettled": {
      const { recipient, amount } = data as Events["poolSettled"];
      return { kind: "settled", actor: recipient, amount: toBigInt(amount) };
    }
    case "poolExpired":
      return { kind: "expired" };
    case "refundClaimed": {
      const { contributor, amount } = data as Events["refundClaimed"];
      return { kind: "refunded", actor: contributor, amount: toBigInt(amount) };
    }
    case "poolCancelled": {
      const { organizer } = data as Events["poolCancelled"];
      return { kind: "cancelled", actor: organizer };
    }
  }
}

function toBigInt(value: { toString(): string }): bigint {
  return BigInt(value.toString());
}
