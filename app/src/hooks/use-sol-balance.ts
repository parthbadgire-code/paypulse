import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";
import { BALANCE_REFRESH_MS, queryKeys } from "@/lib/query-keys";

/** The connected wallet's SOL in lamports. */
export function useSolBalance() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();

  return useQuery({
    queryKey: publicKey ? queryKeys.solBalance(publicKey) : [],
    enabled: publicKey !== null,
    refetchInterval: BALANCE_REFRESH_MS,
    queryFn: () => connection.getBalance(publicKey!),
  });
}
