"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { MessagesSquareIcon } from "lucide-react";
import Link from "next/link";
import { ConnectionError } from "@/components/app/connection-error";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { routes } from "@/config/site";
import { useChainNow } from "@/hooks/use-chain-clock";
import { useOwnContributions, usePools } from "@/hooks/use-pools";
import { byUrgency } from "@/lib/pool-order";
import { poolRoles } from "@/lib/pool-roles";
import { poolPhase } from "@/lib/program/pool";
import { PoolRow } from "./pool-row";

/** Every pool on the cluster, and the ones the connected wallet is part of. */
export function PoolsView() {
  const { publicKey } = useWallet();
  const pools = usePools();
  const { data: ownContributions = [] } = useOwnContributions();
  const now = useChainNow();

  if (pools.isPending) return <PoolListSkeleton />;
  if (pools.isError) return <ConnectionError onRetry={() => pools.refetch()} />;

  const rows = [...pools.data].sort(byUrgency(now)).map((pool) => ({
    pool,
    roles: poolRoles(pool, publicKey, ownContributions),
  }));
  const yours = rows.filter((row) => row.roles.length > 0);

  const list = (
    entries: typeof rows,
    empty: { title: string; body: string },
  ) =>
    entries.length === 0 ? (
      <NoPools {...empty} />
    ) : (
      <ul className="flex flex-col gap-2">
        {entries.map(({ pool, roles }) => (
          <li key={pool.address.toBase58()}>
            <PoolRow
              pool={pool}
              phase={poolPhase(pool, now)}
              secondsLeft={pool.deadline - now}
              roles={roles}
            />
          </li>
        ))}
      </ul>
    );

  return (
    <Tabs defaultValue="all" className="gap-5">
      <TabsList>
        <TabsTrigger value="all">All pools</TabsTrigger>
        <TabsTrigger value="yours">Yours</TabsTrigger>
      </TabsList>
      <TabsContent value="all">
        {list(rows, {
          title: "No pools yet",
          body: "Nobody has opened a pool on this network. Yours can be the first.",
        })}
      </TabsContent>
      <TabsContent value="yours">
        {list(yours, {
          title: publicKey
            ? "Nothing with your wallet yet"
            : "Connect a wallet",
          body: publicKey
            ? "Pools you organize, pay into or get paid from will show up here."
            : "Connect a wallet to see the pools you organize, pay into or get paid from.",
        })}
      </TabsContent>
    </Tabs>
  );
}

function NoPools({ title, body }: { title: string; body: string }) {
  return (
    <Empty className="rounded-3xl bg-foreground/8 py-14">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <MessagesSquareIcon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{body}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link href={routes.create}>Start a pool</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function PoolListSkeleton() {
  return (
    <div aria-label="Loading pools" className="flex flex-col gap-2">
      {[0, 1, 2].map((row) => (
        <Skeleton key={row} className="h-28 rounded-3xl bg-foreground/10" />
      ))}
    </div>
  );
}
