"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { MessagesSquareIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ConnectionError } from "@/components/app/connection-error";
import { Notice } from "@/components/app/notice";
import { PageTitle } from "@/components/app/page-shell";
import { RowSkeleton } from "@/components/app/row-skeleton";
import { CreateGroupDialog } from "@/components/groups/create-group-dialog";
import { ConnectWalletDialog } from "@/components/wallet/connect-wallet-dialog";
import { routes } from "@/config/site";
import { createPool as copy } from "@/content/create";
import { useOwnGroups } from "@/hooks/use-groups";
import { PoolForm } from "./pool-form";

/** The create screen. A pool needs a group, so that comes first. */
export function CreatePoolView({
  address,
}: {
  /** The group in the URL, when the page was opened from one. */
  address?: string;
}) {
  const { data: groups } = useOwnGroups();
  const group = groups?.find((own) => own.address.toBase58() === address);

  return (
    <>
      <div className="flex flex-col gap-3">
        <PageTitle>{group ? copy.titleIn(group.name) : copy.title}</PageTitle>
        <p className="max-w-[52ch] text-lg">{copy.lede}</p>
        {group && groups && groups.length > 1 && (
          <Link
            href={routes.create}
            className="self-start font-semibold underline underline-offset-4"
          >
            {copy.otherGroup}
          </Link>
        )}
      </div>
      <CreateStep group={group?.address.toBase58()} />
    </>
  );
}

/** The one thing to do next: connect, make a group, or fill in the pool. */
function CreateStep({ group }: { group?: string }) {
  const router = useRouter();
  const { publicKey } = useWallet();
  const groups = useOwnGroups();

  if (!publicKey) {
    return (
      <Notice icon={MessagesSquareIcon} {...copy.disconnected}>
        <ConnectWalletDialog />
      </Notice>
    );
  }
  if (groups.isPending) return <RowSkeleton label="Loading your groups" />;
  if (groups.isError) {
    return <ConnectionError onRetry={() => groups.refetch()} />;
  }
  if (groups.data.length === 0) {
    return (
      <Notice icon={UsersIcon} {...copy.noGroups}>
        <CreateGroupDialog
          onCreated={(created) =>
            router.replace(routes.createIn(created.toBase58()))
          }
        />
      </Notice>
    );
  }
  return <PoolForm group={group} />;
}
