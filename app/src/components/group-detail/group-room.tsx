"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { MessagesSquareIcon } from "lucide-react";
import Link from "next/link";
import { Notice } from "@/components/app/notice";
import { PageTitle } from "@/components/app/page-shell";
import { RowSkeleton } from "@/components/app/row-skeleton";
import { PoolList } from "@/components/pools/pool-list";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { groupCopy } from "@/content/group";
import { useInvite, useIsMember } from "@/hooks/use-groups";
import { usePools } from "@/hooks/use-pools";
import type { Group } from "@/lib/program/group";
import { JoinGroup } from "./join-group";
import { People } from "./people";

const { pools: copy } = groupCopy;

/** One group: what it is, who is in it, and everything it pays for. */
export function GroupRoom({ group }: { group: Group }) {
  const { publicKey } = useWallet();
  const { data: isMember, isLoading } = useIsMember(group.address);
  const invite = useInvite(group);
  const pools = usePools();
  const inGroup = pools.data?.filter((pool) =>
    pool.group.equals(group.address),
  );

  const startPool = (label: string) =>
    isMember && (
      <Button asChild>
        <Link href={routes.createIn(group.address.toBase58())}>{label}</Link>
      </Button>
    );

  return (
    <>
      <div className="flex flex-col gap-3">
        <PageTitle>{group.name}</PageTitle>
        <p className="max-w-[52ch] text-lg">{groupCopy.lede}</p>
      </div>

      {!isMember && !isLoading && (
        <JoinGroup
          group={group}
          invite={invite}
          connected={publicKey !== null}
        />
      )}

      <People
        group={group}
        viewer={publicKey}
        invite={isMember ? invite : null}
      />

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-bold">{copy.title}</h2>
          {inGroup && inGroup.length > 0 && startPool(copy.another)}
        </div>
        {!inGroup ? (
          <RowSkeleton label="Loading pools" />
        ) : inGroup.length > 0 ? (
          <PoolList pools={inGroup} />
        ) : (
          <Notice icon={MessagesSquareIcon} {...copy.empty}>
            {startPool(copy.first)}
          </Notice>
        )}
      </section>
    </>
  );
}
