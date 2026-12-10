"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { CircleAlertIcon } from "lucide-react";
import { PoolCard } from "@/components/pool/pool-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cluster } from "@/config/cluster";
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

  const own = contributions.find(
    (entry) => publicKey !== null && entry.contributor.equals(publicKey),
  );
  const supported = pool.mint.equals(cluster.usdcMint);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <h1 className="sr-only">
        {pool.title}: pool for {formatUsdc(pool.target)} USDC
      </h1>

      <PoolCard
        title={pool.title}
        phase={phase}
        target={pool.target}
        shares={
          contributions.length > 0
            ? contributions.map((entry) => entry.amount)
            : [pool.raised]
        }
        recipient={walletLabel(pool.recipient, publicKey)}
        deadline={formatDateTime(pool.deadline - clockOffset)}
        note={
          phase === "open"
            ? `${formatDuration(pool.deadline - now)} left`
            : undefined
        }
        className="w-full"
      />
      <PoolLinks pool={pool} />

      <PoolThread pool={pool} viewer={publicKey} />

      {supported ? (
        <PoolComposer
          pool={pool}
          step={nextStep(pool, phase, publicKey, own)}
          connected={publicKey !== null}
        />
      ) : (
        <Alert>
          <CircleAlertIcon />
          <AlertTitle>This pool is not in USDC</AlertTitle>
          <AlertDescription>
            It collects the token {pool.mint.toBase58()}, which this app does
            not handle, so there is nothing to do with it here.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
