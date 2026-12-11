"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { PoolCard } from "@/components/pool/pool-card";
import { useChainNow, useClockOffset } from "@/hooks/use-chain-clock";
import { usePageField } from "@/hooks/use-page-field";
import { useContributions } from "@/hooks/use-pool";
import { formatDateTime, formatDuration, walletLabel } from "@/lib/format";
import { nextStep } from "@/lib/program/next-step";
import { type Pool, poolPhase } from "@/lib/program/pool";
import { formatUsdc } from "@/lib/usdc";
import { PoolComposer } from "./pool-composer";
import { PoolLinks } from "./pool-links";
import { PoolThread } from "./pool-thread";

/** One pool as a conversation: its label, its history, and what you can do next. */
export function PoolRoom({ pool }: { pool: Pool }) {
  const { publicKey } = useWallet();
  const now = useChainNow();
  const clockOffset = useClockOffset();
  const { data: contributions = [] } = useContributions(pool.address);

  const phase = poolPhase(pool, now);
  usePageField(phase === "settled" || phase === "expired" ? phase : null);

  // A refunded deposit leaves no record, so the split per person is only
  // known while every deposit is still in the pool.
  const held = contributions.reduce((sum, entry) => sum + entry.amount, 0n);
  const shares =
    held === pool.raised
      ? contributions.map((entry) => entry.amount)
      : [pool.raised];

  return (
    <div className="flex flex-1 flex-col gap-6">
      <h1 className="sr-only">
        {pool.title}: pool for {formatUsdc(pool.target)} USDC
      </h1>

      <PoolCard
        title={pool.title}
        phase={phase}
        target={pool.target}
        shares={shares}
        recipient={walletLabel(pool.recipient, publicKey)}
        deadline={formatDateTime(pool.deadline - clockOffset)}
        note={
          phase === "open"
            ? `${formatDuration(pool.deadline - now)} left`
            : undefined
        }
        className="w-full"
      />
      <PoolLinks
        pool={pool}
        closesAt={phase === "open" ? pool.deadline - clockOffset : null}
      />

      <PoolThread pool={pool} viewer={publicKey} />

      <PoolComposer
        pool={pool}
        step={nextStep(pool, {
          phase,
          now,
          viewer: publicKey,
          contributions,
        })}
        connected={publicKey !== null}
      />
    </div>
  );
}
