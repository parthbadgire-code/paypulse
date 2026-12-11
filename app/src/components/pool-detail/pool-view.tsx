"use client";

import { SearchXIcon } from "lucide-react";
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
import { cluster } from "@/config/cluster";
import { routes } from "@/config/site";
import { usePool } from "@/hooks/use-pool";
import { parseAddress } from "@/lib/address";
import type { PublicKey } from "@solana/web3.js";
import { PoolRoom } from "./pool-room";

/** Resolves the address in the URL to a pool, or says why it cannot. */
export function PoolView({ address }: { address: string }) {
  const key = parseAddress(address);
  return key ? <LoadedPool address={key} /> : <PoolNotFound />;
}

function LoadedPool({ address }: { address: PublicKey }) {
  const pool = usePool(address);

  if (pool.isPending) {
    return <Skeleton className="h-52 rounded-3xl bg-foreground/10" />;
  }
  if (pool.isError) return <ConnectionError onRetry={() => pool.refetch()} />;
  if (!pool.data) return <PoolNotFound />;

  return <PoolRoom pool={pool.data} />;
}

function PoolNotFound() {
  return (
    <Empty className="rounded-3xl bg-foreground/8 py-14">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon />
        </EmptyMedia>
        <EmptyTitle>No pool at this address</EmptyTitle>
        <EmptyDescription>
          Check the link, and that the pool was opened on {cluster.label}.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild variant="secondary">
          <Link href={routes.pools}>Browse pools</Link>
        </Button>
      </EmptyContent>
    </Empty>
  );
}
