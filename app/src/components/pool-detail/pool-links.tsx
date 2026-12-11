"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { ExternalLinkIcon, LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { explorerUrl } from "@/lib/explorer";
import type { Pool } from "@/lib/program/pool";
import { CalendarButton } from "./calendar-button";
import { CancelPoolButton } from "./cancel-pool-button";

interface PoolLinksProps {
  pool: Pool;
  /** When collecting stops, on this device's clock. Null once it has. */
  closesAt: number | null;
}

/** Share the pool, remember its deadline, check it on a block explorer, or cancel it. */
export function PoolLinks({ pool, closesAt }: PoolLinksProps) {
  const { publicKey } = useWallet();
  const cancellable =
    pool.raised === 0n &&
    pool.status !== "cancelled" &&
    publicKey?.equals(pool.organizer);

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
      {closesAt !== null && <CalendarButton pool={pool} closesAt={closesAt} />}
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
      {cancellable && <CancelPoolButton pool={pool} />}
    </div>
  );
}
