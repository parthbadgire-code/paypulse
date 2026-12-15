import type { Keypair, PublicKey } from "@solana/web3.js";
import {
  cancelPool,
  contribute,
  createPool,
  closeRecord,
  type Deposit,
  expireAndRefund,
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

/** Pays in. With an `invite`, the wallet joins the pool's group on the way. */
export function useContribute(pool: Pool, invite: Keypair | null) {
  return useTransaction({
    send: (program, deposit: Deposit) =>
      contribute(program, pool, deposit, invite),
    success: "Your money is in the pool.",
  });
}

export function useSettlePool(pool: Pool) {
  return useTransaction({
    send: (program) => settlePool(program, pool),
    success: "Collected. The full amount is in your wallet.",
  });
}

/** Closes the pool and returns the deposits of the wallets given when it runs. */
export function useExpirePool(pool: Pool, success: string) {
  return useTransaction({
    send: (program, contributors: PublicKey[]) =>
      expireAndRefund(program, pool, contributors),
    success,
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

export function useCloseRecord(pool: Pool) {
  return useTransaction({
    send: (program) => closeRecord(program, pool),
    success: "Done. The SOL is back in your wallet.",
  });
}

export function useCancelPool(pool: Pool) {
  return useTransaction({
    send: (program) => cancelPool(program, pool),
    success: "Pool cancelled.",
  });
}
