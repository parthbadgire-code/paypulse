"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import type { Keypair } from "@solana/web3.js";
import { ExternalLinkIcon, Share2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { poolActions } from "@/content/pool";
import { explorerUrl } from "@/lib/explorer";
import { formatDateTime } from "@/lib/format";
import { withInvite } from "@/lib/invite";
import type { Pool } from "@/lib/program/pool";
import { shareLink } from "@/lib/share";
import { CalendarButton } from "./calendar-button";
import { CancelPoolButton } from "./cancel-pool-button";

const { share: copy } = poolActions;

interface PoolLinksProps {
  pool: Pool;
  /** When collecting stops, on this device's clock. Null once it has. */
  closesAt: number | null;
  /** Goes into the shared link, so friends can join the group as they pay in. */
  invite: Keypair | null;
}

/** Share the pool, remember its deadline, check it on a block explorer, or cancel it. */
export function PoolLinks({ pool, closesAt, invite }: PoolLinksProps) {
  const { publicKey } = useWallet();
  const cancellable =
    pool.raised === 0n &&
    pool.status !== "cancelled" &&
    publicKey?.equals(pool.organizer);

  const share = () => {
    const url = window.location.origin + routes.pool(pool.address.toBase58());
    const closes = closesAt === null ? null : formatDateTime(closesAt);
    return shareLink({
      title: pool.title,
      text: copy.text(pool, closes),
      url: invite ? withInvite(url, invite) : url,
    });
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
