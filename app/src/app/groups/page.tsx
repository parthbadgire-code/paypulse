import type { Metadata } from "next";
import { PageShell, PageTitle } from "@/components/app/page-shell";
import { GroupsView } from "@/components/groups/groups-view";
import { groupCopy } from "@/content/group";

export const metadata: Metadata = { title: groupCopy.list.title };

export default function GroupsPage() {
  return (
    <PageShell>
      <PageTitle>{groupCopy.list.title}</PageTitle>
      <GroupsView />
    </PageShell>
  );
}
