import { useAnchorWallet, useConnection } from "@solana/wallet-adapter-react";
import { useMemo } from "react";
import { createProgram, type PaypulseProgram } from "@/lib/program/client";

/** The program client for the current connection, signing with the connected wallet if there is one. */
export function useProgram(): PaypulseProgram {
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  return useMemo(() => createProgram(connection, wallet), [connection, wallet]);
}
