import { useConnection } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { deviceSeconds, fetchClockOffset } from "@/lib/chain-clock";
import { queryKeys } from "@/lib/query-keys";

const OFFSET_REFRESH_MS = 30_000;

/** Seconds the validator's clock is ahead of this device. Zero until measured. */
export function useClockOffset(): number {
  const { connection } = useConnection();
  const { data = 0 } = useQuery({
    queryKey: queryKeys.clockOffset,
    queryFn: () => fetchClockOffset(connection),
    refetchInterval: OFFSET_REFRESH_MS,
  });
  return data;
}

/** The validator's unix time in seconds, updated once a second. */
export function useChainNow(): number {
  const offset = useClockOffset();
  const [device, setDevice] = useState(deviceSeconds);

  useEffect(() => {
    setDevice(deviceSeconds());
    const timer = setInterval(() => setDevice(deviceSeconds()), 1000);
    return () => clearInterval(timer);
  }, []);

  return device + offset;
}
