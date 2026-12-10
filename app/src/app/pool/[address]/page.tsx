import type { Metadata } from "next";
import { PageShell } from "@/components/app/page-shell";
import { PoolView } from "@/components/pool-detail/pool-view";

export const metadata: Metadata = { title: "Pool" };

export default async function PoolPage({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const { address } = await params;

  return (
    <PageShell className="max-w-2xl flex-1">
      <PoolView address={address} />
    </PageShell>
  );
}
