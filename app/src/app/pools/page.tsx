import type { Metadata } from "next";
import Link from "next/link";
import { PageShell, PageTitle } from "@/components/app/page-shell";
import { PoolsView } from "@/components/pools/pools-view";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";

export const metadata: Metadata = { title: "Pools" };

export default function PoolsPage() {
  return (
    <PageShell>
      <div className="flex items-end justify-between gap-4">
        <PageTitle>Pools</PageTitle>
        {/* The header carries this button on wider screens. */}
        <Button asChild className="md:hidden">
          <Link href={routes.create}>Start a pool</Link>
        </Button>
      </div>
      <PoolsView />
    </PageShell>
  );
}
