import type { Metadata } from "next";
import { PageShell } from "@/components/app/page-shell";
import { CreatePoolView } from "@/components/create/create-pool-view";
import { createPool } from "@/content/create";

export const metadata: Metadata = { title: createPool.title };

export default async function CreatePoolPage({
  searchParams,
}: {
  searchParams: Promise<{ group?: string }>;
}) {
  const { group } = await searchParams;

  return (
    <PageShell className="max-w-5xl">
      <CreatePoolView address={group} />
    </PageShell>
  );
}
