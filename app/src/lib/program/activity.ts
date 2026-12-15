import { EventParser, type IdlEvents } from "@coral-xyz/anchor";
import type {
  Connection,
  PublicKey,
  VersionedTransactionResponse,
} from "@solana/web3.js";
import type { PaypulseProgram } from "./client";
import type { Paypulse } from "./idl/paypulse";

type Events = IdlEvents<Paypulse>;
type EventName = Exclude<
  keyof Events,
  "groupCreated" | "memberJoined" | "inviteReset"
>;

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

/** Concurrent `getTransaction` calls per wave, gentle enough for public RPCs. */
const FETCH_CHUNK_SIZE = 10;
const MAX_CACHED_TRANSACTIONS = 1_000;

/** Confirmed transactions are immutable, so each signature is fetched at most once per RPC. */
const transactionCache = new Map<string, VersionedTransactionResponse>();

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

  const transactions = await fetchTransactions(
    connection,
    succeeded.map((entry) => entry.signature),
  );

  const parser = new EventParser(program.programId, program.coder);
  return transactions.flatMap((transaction, index) => {
    const logs = transaction?.meta?.logMessages;
    if (!logs) return [];

    const { signature } = succeeded[index];
    const time = transaction.blockTime ?? null;
    return (
      [...parser.parseLogs(logs)]
        // A deposit can share its transaction with joining the group, whose
        // event names no pool.
        .filter((event) =>
          (event.data.pool as PublicKey | undefined)?.equals(pool),
        )
        .map((event) => ({
          ...toPoolEvent(event.name as EventName, event.data),
          signature,
          time,
        }))
    );
  });
}

async function fetchTransactions(
  connection: Connection,
  signatures: string[],
): Promise<(VersionedTransactionResponse | null)[]> {
  const missing = signatures.filter(
    (signature) => !transactionCache.has(cacheKey(connection, signature)),
  );

  for (let start = 0; start < missing.length; start += FETCH_CHUNK_SIZE) {
    const chunk = missing.slice(start, start + FETCH_CHUNK_SIZE);
    const fetched = await Promise.all(
      chunk.map((signature) =>
        connection.getTransaction(signature, {
          maxSupportedTransactionVersion: 0,
        }),
      ),
    );
    fetched.forEach((transaction, index) => {
      if (transaction)
        rememberTransaction(connection, chunk[index], transaction);
    });
  }

  return signatures.map(
    (signature) =>
      transactionCache.get(cacheKey(connection, signature)) ?? null,
  );
}

function cacheKey(connection: Connection, signature: string): string {
  return `${connection.rpcEndpoint}:${signature}`;
}

function rememberTransaction(
  connection: Connection,
  signature: string,
  transaction: VersionedTransactionResponse,
): void {
  if (transactionCache.size >= MAX_CACHED_TRANSACTIONS) {
    const oldest = transactionCache.keys().next().value;
    if (oldest !== undefined) transactionCache.delete(oldest);
  }
  transactionCache.set(cacheKey(connection, signature), transaction);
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
