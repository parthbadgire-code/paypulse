"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { MessagesSquareIcon } from "lucide-react";
import Link from "next/link";
import { ConnectionError } from "@/components/app/connection-error";
import { Notice } from "@/components/app/notice";
import { RowSkeleton } from "@/components/app/row-skeleton";
import { Button } from "@/components/ui/button";
import { ConnectWalletDialog } from "@/components/wallet/connect-wallet-dialog";
import { routes } from "@/config/site";
import { useOwnGroups } from "@/hooks/use-groups";
import { usePools } from "@/hooks/use-pools";
import { PoolList } from "./pool-list";

/** The pools of the connected wallet's groups, and any that will pay it. */
export function PoolsView() {
  const { publicKey } = useWallet();
  const pools = usePools();
  const groups = useOwnGroups();

  if (!publicKey) {
    return (
      <Notice
        icon={MessagesSquareIcon}
        title="Connect a wallet"
        body="Connect a wallet to see the pools in your groups, and any that will pay you."
      >
        <ConnectWalletDialog />
      </Notice>
    );
  }
  if (pools.isError || groups.isError) {
    return (
      <ConnectionError
        onRetry={() => {
          void pools.refetch();
          void groups.refetch();
        }}
      />
    );
  }
  if (pools.isPending || groups.isPending) {
    return <RowSkeleton label="Loading pools" />;
  }

  const yours = pools.data.filter(
    (pool) =>
      pool.recipient.equals(publicKey) ||
      groups.data.some((group) => group.address.equals(pool.group)),
  );
  if (yours.length === 0) {
    return (
      <Notice
        icon={MessagesSquareIcon}
        title="No pools yet"
        body="Pools in your groups show up here, and so does any pool that will pay you."
      >
        <Button asChild>
          <Link href={routes.create}>Start a pool</Link>
        </Button>
      </Notice>
    );
  }
  return <PoolList pools={yours} groups={groups.data} />;
}
