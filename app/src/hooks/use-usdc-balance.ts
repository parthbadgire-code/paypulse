import {
  getAccount,
  getAssociatedTokenAddressSync,
  TokenAccountNotFoundError,
} from "@solana/spl-token";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";
import { cluster } from "@/config/cluster";
import { BALANCE_REFRESH_MS, queryKeys } from "@/lib/query-keys";

/** The connected wallet's USDC in base units. */
export function useUsdcBalance() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();

  return useQuery({
    queryKey: publicKey ? queryKeys.usdcBalance(publicKey) : [],
    enabled: publicKey !== null,
    refetchInterval: BALANCE_REFRESH_MS,
    queryFn: async () => {
      const address = getAssociatedTokenAddressSync(
        cluster.usdcMint,
        publicKey!,
      );
      try {
        return (await getAccount(connection, address)).amount;
      } catch (error) {
        // A wallet that has never held USDC has no token account yet.
        if (error instanceof TokenAccountNotFoundError) return 0n;
        throw error;
      }
    },
  });
}
