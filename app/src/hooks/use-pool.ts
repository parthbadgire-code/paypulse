import { useConnection } from "@solana/wallet-adapter-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { PublicKey } from "@solana/web3.js";
import { useEffect } from "react";
import { fetchPoolActivity } from "@/lib/program/activity";
import { fetchContributions, fetchPool } from "@/lib/program/queries";
import { queryKeys } from "@/lib/query-keys";
import { useProgram } from "./use-program";

/**
 * One pool, kept live: every instruction writes to the pool account, so a
 * change there refreshes the pool and everything read alongside it.
 */
export function usePool(address: PublicKey) {
  const program = useProgram();
  const { connection } = useConnection();
  const queryClient = useQueryClient();

  useEffect(() => {
    const subscription = connection.onAccountChange(address, () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pool(address) });
    });
    return () => {
      void connection.removeAccountChangeListener(subscription);
    };
  }, [address, connection, queryClient]);

  return useQuery({
    queryKey: queryKeys.pool(address),
    queryFn: () => fetchPool(program, address),
  });
}

/** Everyone who has put money into the pool. */
export function useContributions(pool: PublicKey) {
  const program = useProgram();
  return useQuery({
    queryKey: queryKeys.contributions(pool),
    queryFn: () => fetchContributions(program, pool),
  });
}

/** The pool's history, oldest first. */
export function usePoolActivity(pool: PublicKey) {
  const program = useProgram();
  return useQuery({
    queryKey: queryKeys.activity(pool),
    queryFn: () => fetchPoolActivity(program, pool),
  });
}
