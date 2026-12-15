"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { UsersIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { ConnectionError } from "@/components/app/connection-error";
import { Notice } from "@/components/app/notice";
import { RowSkeleton } from "@/components/app/row-skeleton";
import { ConnectWalletDialog } from "@/components/wallet/connect-wallet-dialog";
import { routes } from "@/config/site";
import { groupCopy } from "@/content/group";
import { useOwnGroups } from "@/hooks/use-groups";
import { usePools } from "@/hooks/use-pools";
import { CreateGroupDialog } from "./create-group-dialog";
import { GroupRow } from "./group-row";

const { list: copy } = groupCopy;

/** The groups the connected wallet belongs to. */
export function GroupsView() {
  const router = useRouter();
  const { publicKey } = useWallet();
  const groups = useOwnGroups();
  const { data: pools = [] } = usePools();

  if (!publicKey) {
    return (
      <Notice icon={UsersIcon} {...copy.disconnected}>
        <ConnectWalletDialog />
      </Notice>
    );
  }
  if (groups.isPending) return <RowSkeleton label="Loading groups" />;
  if (groups.isError) {
    return <ConnectionError onRetry={() => groups.refetch()} />;
  }

  const newGroup = (
    <CreateGroupDialog
      onCreated={(group) => router.push(routes.group(group.toBase58()))}
    />
  );
  if (groups.data.length === 0) {
    return (
      <Notice icon={UsersIcon} {...copy.empty}>
        {newGroup}
      </Notice>
    );
  }

  return (
    <div className="flex flex-col items-start gap-5">
      <ul className="flex w-full flex-col gap-2">
        {groups.data.map((group) => (
          <li key={group.address.toBase58()}>
            <GroupRow
              group={group}
              pools={pools.filter((pool) => pool.group.equals(group.address))}
            />
          </li>
        ))}
      </ul>
      {newGroup}
    </div>
  );
}
