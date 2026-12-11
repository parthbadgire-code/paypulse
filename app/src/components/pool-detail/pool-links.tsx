"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { ExternalLinkIcon, Share2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { poolActions } from "@/content/pool";
import { explorerUrl } from "@/lib/explorer";
import { formatDateTime } from "@/lib/format";
import type { Pool } from "@/lib/program/pool";
import { CalendarButton } from "./calendar-button";
import { CancelPoolButton } from "./cancel-pool-button";

const { share: copy } = poolActions;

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

  // Phones hand the pool's progress to whichever chat the person picks.
  // Where the browser cannot share, the link goes to the clipboard.
  const share = async () => {
    const url = window.location.href;
    if (!navigator.share) {
      // The browser can refuse the clipboard, for example inside a frame.
      await navigator.clipboard.writeText(url).then(
        () => toast.success(copy.copied),
        () => toast.error(copy.refused),
      );
      return;
    }

    const closes = closesAt === null ? null : formatDateTime(closesAt);
    // Rejects when the person closes the share sheet, which is not an error.
    await navigator
      .share({ title: pool.title, text: copy.text(pool, closes), url })
      .catch(() => undefined);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={share}>
        <Share2Icon data-icon="inline-start" />
        {copy.label}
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
