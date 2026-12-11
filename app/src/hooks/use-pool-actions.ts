import type { PublicKey } from "@solana/web3.js";
import { useRouter } from "next/navigation";
import { routes } from "@/config/site";
import {
  cancelPool,
  contribute,
  createPool,
  type Deposit,
  expirePool,
  type PoolTerms,
  sendRefunds,
  settlePool,
} from "@/lib/program/instructions";
import type { Pool } from "@/lib/program/pool";
import { useTransaction } from "./use-transaction";

export function useCreatePool() {
  return useTransaction({
    send: (program, terms: PoolTerms) => createPool(program, terms),
    success: "Your pool is open. Share the link to start collecting.",
  });
}

export function useContribute(pool: Pool) {
  return useTransaction({
    send: (program, deposit: Deposit) => contribute(program, pool, deposit),
    success: "Your money is in the pool.",
  });
}

export function useSettlePool(pool: Pool) {
  return useTransaction({
    send: (program) => settlePool(program, pool),
    success: "Collected. The full amount is in your wallet.",
  });
}

export function useExpirePool(pool: Pool) {
  return useTransaction({
    send: (program) => expirePool(program, pool),
    success: "Pool marked expired. Refunds are open.",
  });
}

/** Sends deposits back to the wallets given when the mutation runs. */
export function useSendRefunds(pool: Pool, success: string) {
  return useTransaction({
    send: (program, contributors: PublicKey[]) =>
      sendRefunds(program, pool, contributors),
    success,
  });
}

/** Removes the pool, then leaves its page, which no longer has anything to show. */
export function useCancelPool(pool: Pool) {
  const router = useRouter();
  return useTransaction({
    send: (program) => cancelPool(program, pool),
    success: "Pool removed. Its deposit is back in your wallet.",
    onConfirmed: () => router.push(routes.pools),
  });
}
