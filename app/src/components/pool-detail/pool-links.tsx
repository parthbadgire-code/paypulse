"use client";

import { ExternalLinkIcon, LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { explorerUrl } from "@/lib/explorer";
import type { Pool } from "@/lib/program/pool";

/** Share the pool, or check it on a block explorer. */
export function PoolLinks({ pool }: { pool: Pool }) {
  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied. Send it to the group.");
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={copyLink}>
        <LinkIcon data-icon="inline-start" />
        Copy link
      </Button>
      <Button asChild variant="outline" size="sm">
        <a
          href={explorerUrl("address", pool.address.toBase58())}
          target="_blank"
          rel="noreferrer"
        >
          View on Explorer
          <ExternalLinkIcon data-icon="inline-end" />
        </a>
      </Button>
    </div>
  );
}
