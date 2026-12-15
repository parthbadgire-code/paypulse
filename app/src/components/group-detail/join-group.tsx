"use client";

import type { Keypair } from "@solana/web3.js";
import { ConfirmAction } from "@/components/pool-detail/confirm-action";
import { WaitingBar } from "@/components/pool-detail/waiting-bar";
import { groupCopy } from "@/content/group";
import { useJoinGroup } from "@/hooks/use-group-actions";
import type { Group } from "@/lib/program/group";

/** The way into a group for a wallet that is not in it yet. */
export function JoinGroup({
  group,
  invite,
  connected,
}: {
  group: Group;
  invite: Keypair | null;
  connected: boolean;
}) {
  const join = useJoinGroup(group);

  if (!invite) {
    return <WaitingBar connected={connected}>{groupCopy.closed}</WaitingBar>;
  }
  if (!connected) {
    return (
      <WaitingBar connected={false}>
        You are invited to {group.name}. Connect a wallet to join.
      </WaitingBar>
    );
  }
  return (
    <ConfirmAction
      label={groupCopy.join.label(group.name)}
      preview={groupCopy.join.preview}
      pending={join.isPending}
      onConfirm={() => join.mutate(invite)}
    />
  );
}
