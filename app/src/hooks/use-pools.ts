import { useWallet } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";
import { fetchContributionsBy, fetchPools } from "@/lib/program/queries";
import { queryKeys } from "@/lib/query-keys";
import { useProgram } from "./use-program";

/** Every pool on the active cluster. */
export function usePools() {
  const program = useProgram();
  return useQuery({
    queryKey: queryKeys.pools,
    queryFn: () => fetchPools(program),
  });
}

/** The connected wallet's deposits that pools still hold. */
export function useOwnContributions() {
  const program = useProgram();
  const { publicKey } = useWallet();
  return useQuery({
    queryKey: publicKey ? queryKeys.contributionsBy(publicKey) : [],
    queryFn: () => fetchContributionsBy(program, publicKey!),
    enabled: publicKey !== null,
  });
}
