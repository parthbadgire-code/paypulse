"use client";

import type { PublicKey } from "@solana/web3.js";
import { Bubble } from "@/components/chat/bubble";
import { Message } from "@/components/chat/message";
import { SystemNote } from "@/components/chat/system-note";
import { Thread, ThreadItem } from "@/components/chat/thread";
import { MoneyBubble } from "@/components/pool/money-bubble";
import { Skeleton } from "@/components/ui/skeleton";
import { usePoolActivity } from "@/hooks/use-pool";
import { explorerUrl } from "@/lib/explorer";
import { shortAddress, walletLabel } from "@/lib/format";
import type { PoolActivity } from "@/lib/program/activity";
import type { Pool } from "@/lib/program/pool";
import { formatUsdc } from "@/lib/usdc";

interface PoolThreadProps {
  pool: Pool;
  viewer: PublicKey | null;
}

/** Everything that has happened to the pool, as a conversation. */
export function PoolThread({ pool, viewer }: PoolThreadProps) {
  const activity = usePoolActivity(pool.address);

  if (activity.isPending) return <ThreadSkeleton />;
  if (activity.isError) {
    return (
      <div className="flex flex-1 items-end justify-center">
        <SystemNote>The history could not be loaded right now.</SystemNote>
      </div>
    );
  }

  return (
    <Thread className="flex-1 justify-end">
      {activity.data.map((entry) => (
        <ThreadItem
          key={`${entry.signature}:${entry.kind}`}
          align={alignment(entry, viewer)}
        >
          <ActivityRow entry={entry} pool={pool} viewer={viewer} />
        </ThreadItem>
      ))}
    </Thread>
  );
}

function sentBy(entry: PoolActivity, viewer: PublicKey | null): boolean {
  return "actor" in entry && viewer !== null && entry.actor.equals(viewer);
}

function alignment(entry: PoolActivity, viewer: PublicKey | null) {
  if (entry.kind !== "contributed" && entry.kind !== "refunded")
    return "center";
  return sentBy(entry, viewer) ? "end" : "start";
}

function ActivityRow({
  entry,
  pool,
  viewer,
}: PoolThreadProps & { entry: PoolActivity }) {
  switch (entry.kind) {
    case "created":
      return (
        <SystemNote>
          {walletLabel(entry.actor, viewer)} opened “{pool.title}”.
        </SystemNote>
      );

    case "contributed":
    case "refunded": {
      const mine = sentBy(entry, viewer);
      const returned = entry.kind === "refunded";
      const side = mine ? "out" : "in";
      return (
        <Message
          author={shortAddress(entry.actor)}
          side={side}
          meta={<Receipt signature={entry.signature} />}
        >
          {entry.kind === "contributed" && entry.note && (
            <Bubble side={side} className="wrap-anywhere">
              {entry.note}
            </Bubble>
          )}
          <MoneyBubble
            amount={entry.amount}
            side={side}
            caption={
              returned
                ? `back to ${mine ? "your" : "their"} wallet`
                : "into the pool"
            }
          />
        </Message>
      );
    }

    case "settled":
      return (
        <SystemNote tone="settled">
          {walletLabel(entry.actor, viewer)} collected{" "}
          {formatUsdc(entry.amount)} USDC.
        </SystemNote>
      );

    case "expired":
      return (
        <SystemNote tone="expired">
          {pool.raised < pool.target
            ? `Closed at ${formatUsdc(pool.raised)} of ${formatUsdc(pool.target)} USDC.`
            : "The recipient did not collect in time."}{" "}
          Refunds are open.
        </SystemNote>
      );

    case "cancelled":
      return (
        <SystemNote>
          {walletLabel(entry.actor, viewer)} cancelled this pool.
        </SystemNote>
      );
  }
}

function Receipt({ signature }: { signature: string }) {
  return (
    <a href={explorerUrl("tx", signature)} target="_blank" rel="noreferrer">
      Receipt
    </a>
  );
}

function ThreadSkeleton() {
  return (
    <div
      aria-label="Loading history"
      className="flex flex-1 flex-col justify-end gap-2.5"
    >
      <Skeleton className="h-11 w-56 rounded-3xl bg-foreground/10" />
      <Skeleton className="h-11 w-48 self-end rounded-3xl bg-foreground/10" />
    </div>
  );
}
