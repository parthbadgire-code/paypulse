import { connection } from "./env";

/**
 * Calls one of surfpool's `surfnet_*` cheatcodes. They exist only on a
 * surfpool validator, which is why the suite cannot run anywhere else.
 */
export async function cheatcode(
  method: string,
  params: unknown[],
): Promise<void> {
  const response = await fetch(connection.rpcEndpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });

  const body = (await response.json()) as { error?: unknown };
  if (body.error) {
    throw new Error(
      `${method} failed (is the validator surfpool?): ${JSON.stringify(body.error)}`,
    );
  }
}
