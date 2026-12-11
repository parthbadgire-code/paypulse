import {
  claimRefund,
  contribute,
  createPool,
  expirePool,
  type PoolTerms,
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
    send: (program, amount: bigint) => contribute(program, pool, amount),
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
    success: "Pool marked expired. Contributors can take their money back.",
  });
}

export function useClaimRefund(pool: Pool) {
  return useTransaction({
    send: (program) => claimRefund(program, pool),
    success: "Refunded. Your deposit is back in your wallet.",
  });
}
