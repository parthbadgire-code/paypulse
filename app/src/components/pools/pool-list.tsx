"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useChainNow } from "@/hooks/use-chain-clock";
import { useOwnContributions } from "@/hooks/use-pools";
import { byUrgency } from "@/lib/pool-order";
import { poolRoles } from "@/lib/pool-roles";
import type { Group } from "@/lib/program/group";
import { type Pool, poolPhase } from "@/lib/program/pool";
import { PoolRow } from "./pool-row";

/** Pools as an inbox, the ones that need someone first. */
export function PoolList({
  pools,
  groups = [],
}: {
  pools: Pool[];
  /** Given where pools of several groups are mixed, to name each one's. */
  groups?: Group[];
}) {
  const { publicKey } = useWallet();
  const { data: ownContributions = [] } = useOwnContributions();
  const now = useChainNow();

  return (
    <ul className="flex flex-col gap-2">
      {[...pools].sort(byUrgency(now)).map((pool) => (
        <li key={pool.address.toBase58()}>
          <PoolRow
            pool={pool}
            phase={poolPhase(pool, now)}
            secondsLeft={pool.deadline - now}
            roles={poolRoles(pool, publicKey, ownContributions)}
            group={
              groups.find((group) => group.address.equals(pool.group))?.name
            }
          />
        </li>
      ))}
    </ul>
  );
}
