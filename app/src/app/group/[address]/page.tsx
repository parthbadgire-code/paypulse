import type { Metadata } from "next";
import { PageShell } from "@/components/app/page-shell";
import { GroupView } from "@/components/group-detail/group-view";

export const metadata: Metadata = { title: "Group" };

export default async function GroupPage({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const { address } = await params;

  return (
    <PageShell>
      <GroupView address={address} />
    </PageShell>
  );
}
