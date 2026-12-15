"use client";

import type { PublicKey } from "@solana/web3.js";
import { SearchXIcon } from "lucide-react";
import { ConnectionError } from "@/components/app/connection-error";
import { Notice } from "@/components/app/notice";
import { RowSkeleton } from "@/components/app/row-skeleton";
import { cluster } from "@/config/cluster";
import { useGroup } from "@/hooks/use-groups";
import { parseAddress } from "@/lib/address";
import { GroupRoom } from "./group-room";

/** Resolves the address in the URL to a group, or says why it cannot. */
export function GroupView({ address }: { address: string }) {
  const key = parseAddress(address);
  return key ? <LoadedGroup address={key} /> : <GroupNotFound />;
}

function LoadedGroup({ address }: { address: PublicKey }) {
  const group = useGroup(address);

  if (group.isPending) return <RowSkeleton label="Loading group" />;
  if (group.isError) return <ConnectionError onRetry={() => group.refetch()} />;
  if (!group.data) return <GroupNotFound />;

  return <GroupRoom group={group.data} />;
}

function GroupNotFound() {
  return (
    <Notice
      icon={SearchXIcon}
      title="No group at this address"
      body={`Check the link, and that the group was created on ${cluster.label}.`}
    />
  );
}
