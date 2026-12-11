import type { Metadata } from "next";
import { PageShell } from "@/components/app/page-shell";
import { PoolView } from "@/components/pool-detail/pool-view";
import { site } from "@/config/site";
import { loadPoolPreview } from "@/lib/pool-preview";
import { formatUsdc } from "@/lib/usdc";

interface PoolPageProps {
  params: Promise<{ address: string }>;
}

/** Names the pool in the browser tab and in the preview of a shared link. */
export async function generateMetadata({
  params,
}: PoolPageProps): Promise<Metadata> {
  const { address } = await params;
  const pool = await loadPoolPreview(address);
  if (!pool) return { title: "Pool" };

  const description = `${formatUsdc(pool.raised)} of ${formatUsdc(pool.target)} USDC collected. ${site.rule}`;
  return {
    title: pool.title,
    description,
    openGraph: { title: pool.title, description },
    twitter: { card: "summary_large_image", title: pool.title, description },
  };
}

export default async function PoolPage({ params }: PoolPageProps) {
  const { address } = await params;

  return (
    <PageShell className="max-w-2xl flex-1">
      <PoolView address={address} />
    </PageShell>
  );
}
