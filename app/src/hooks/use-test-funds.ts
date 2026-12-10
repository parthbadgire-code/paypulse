import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cluster } from "@/config/cluster";
import { requestTestFunds } from "@/lib/localnet/faucet";
import { useUsdcBalance } from "./use-usdc-balance";

/** Tops the connected wallet up with SOL and test USDC. Localnet only. */
export function useTestFunds() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const { data: balance = 0n } = useUsdcBalance();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!publicKey) throw new Error("Connect a wallet first.");
      await requestTestFunds(connection, publicKey, cluster.usdcMint, balance);
    },
    onSuccess: () => {
      toast.success("Added 1,000 test USDC and 5 SOL to this wallet.");
      return queryClient.invalidateQueries();
    },
    onError: () => {
      toast.error("Could not reach the local validator. Is Surfpool running?");
    },
  });
}
