import Link from "next/link";
import { ChatAvatar } from "@/components/chat/chat-avatar";
import { AnimatedUsdc } from "@/components/motion/animated-usdc";
import { PoolProgress } from "@/components/pool/pool-progress";
import { PoolStatusBadge } from "@/components/pool/pool-status-badge";
import { Badge } from "@/components/ui/badge";
import { routes } from "@/config/site";
import { formatDuration, shortAddress } from "@/lib/format";
import { RECIPIENT_ROLE } from "@/lib/pool-roles";
import { type Pool, type PoolPhase } from "@/lib/program/pool";
import { formatUsdc } from "@/lib/usdc";

interface PoolRowProps {
  pool: Pool;
  phase: PoolPhase;
  /** Seconds until the deadline on the validator's clock. */
  secondsLeft: number;
  /** How the connected wallet is involved, such as "You organize". */
  roles: string[];
  /** Name of its group, where the list mixes several. */
  group?: string;
}

/** A pool as one line of the inbox. */
export function PoolRow({
  pool,
  phase,
  secondsLeft,
  roles,
  group,
}: PoolRowProps) {
  const collectable = phase === "full" && roles.includes(RECIPIENT_ROLE);

  return (
    <Link
      href={routes.pool(pool.address.toBase58())}
      className="flex items-center gap-4 rounded-3xl bg-card p-4 text-card-foreground outline-ring transition-transform duration-300 ease-out-expo hover:-translate-y-0.5 focus-visible:outline-2"
    >
      <ChatAvatar name={pool.title} className="size-11 max-sm:hidden" />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-heading text-lg font-bold">
              {pool.title}
            </p>
            {group && (
              <p className="truncate text-sm text-muted-foreground">{group}</p>
            )}
          </div>
          {collectable ? (
            <Badge>Ready to collect</Badge>
          ) : (
            <PoolStatusBadge phase={phase} />
          )}
        </div>
        <PoolProgress
          phase={phase}
          target={pool.target}
          shares={[pool.raised]}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="amount">
            <AnimatedUsdc amount={pool.raised} /> of {formatUsdc(pool.target)}{" "}
            USDC to {shortAddress(pool.recipient)}
            {phase === "open" && ` · ${formatDuration(secondsLeft)} left`}
          </span>
          <span className="flex gap-1.5">
            {roles.map((role) => (
              <Badge key={role} variant="outline">
                {role}
              </Badge>
            ))}
          </span>
        </div>
      </div>
    </Link>
  );
}
