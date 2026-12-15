import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { ChatAvatar } from "@/components/chat/chat-avatar";
import { routes } from "@/config/site";
import { useMembers } from "@/hooks/use-groups";
import type { Group } from "@/lib/program/group";
import type { Pool } from "@/lib/program/pool";
import { GroupStats } from "./group-stats";

/** A group as one line of the inbox. */
export function GroupRow({
  group,
  pools,
}: {
  group: Group;
  /** The pools opened in this group. */
  pools: Pool[];
}) {
  const { data: members } = useMembers(group.address);

  return (
    <Link
      href={routes.group(group.address.toBase58())}
      className="flex items-center gap-4 rounded-3xl bg-card p-4 text-card-foreground outline-ring transition-transform duration-300 ease-out-expo hover:-translate-y-0.5 focus-visible:outline-2"
    >
      <ChatAvatar name={group.name} className="size-11" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate font-heading text-lg font-bold">{group.name}</p>
        <GroupStats members={members?.length} pools={pools} />
      </div>
      <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
    </Link>
  );
}
