"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import Link from "next/link";
import { ChatAvatar } from "@/components/chat/chat-avatar";
import { PoolCard } from "@/components/pool/pool-card";
import { routes } from "@/config/site";
import { useChainNow, useClockOffset } from "@/hooks/use-chain-clock";
import { useGroup, useInvite, useIsMember } from "@/hooks/use-groups";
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

  const { data: group } = useGroup(pool.group);
  const { data: isMember } = useIsMember(pool.group);
  const invite = useInvite(group);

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

      {group && (
        <Link
          href={routes.group(group.address.toBase58())}
          className="flex items-center gap-2.5 self-start rounded-full font-semibold outline-ring underline-offset-4 hover:underline focus-visible:outline-2"
        >
          <ChatAvatar name={group.name} />
          {group.name}
        </Link>
      )}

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
        invite={invite}
      />

      <PoolThread pool={pool} viewer={publicKey} />

      <PoolComposer
        pool={pool}
        step={nextStep(pool, {
          phase,
          now,
          viewer: publicKey,
          // Until membership is known, nobody is turned away.
          canPayIn: isMember !== false || invite !== null,
          contributions,
        })}
        connected={publicKey !== null}
        joining={
          isMember === false && group && invite ? { group, invite } : null
        }
      />
    </div>
  );
}
