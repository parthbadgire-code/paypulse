import { cn } from "cn";
import { AnimatedUsdc } from "@/components/motion/animated-usdc";
import type { PoolPhase } from "@/lib/program/pool";
import { formatUsdc } from "@/lib/usdc";
import { PoolProgress } from "./pool-progress";
import { PoolStatusBadge } from "./pool-status-badge";

export interface PoolCardProps {
  /** What the pool is for. */
  title: string;
  phase: PoolPhase;
  target: bigint;
  /** What each contributor has put in, in base units. */
  shares: bigint[];
  /** Who gets paid, as shown to people: a name or a short address. */
  recipient: string;
  /** When collecting stops, as shown to people. */
  deadline: string;
  /** Extra line beside the status, such as the time left. */
  note?: string;
  className?: string;
}

/**
 * The pool's label: name, state, amount, progress, recipient and deadline. It is
 * the same on every screen so a pool is recognised wherever it appears.
 */
export function PoolCard({
  title,
  phase,
  target,
  shares,
  recipient,
  deadline,
  note,
  className,
}: PoolCardProps) {
  const raised = shares.reduce((sum, share) => sum + share, 0n);

  return (
    <article
      className={cn(
        "flex w-88 max-w-full flex-col gap-4 rounded-3xl bg-card p-5 text-card-foreground",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3">
        <PoolStatusBadge phase={phase} />
        {note && (
          <span className="amount text-sm text-muted-foreground">{note}</span>
        )}
      </header>

      <div className="flex flex-col gap-1.5">
        <h3 className="text-lg leading-tight font-bold wrap-anywhere">
          {title}
        </h3>
        <p className="font-heading text-3xl leading-none font-extrabold tracking-tight sm:text-4xl">
          <AnimatedUsdc amount={raised} />
          <span className="text-lg font-semibold whitespace-nowrap text-muted-foreground sm:text-xl">
            {" "}
            of {formatUsdc(target)} USDC
          </span>
        </p>
      </div>

      <PoolProgress phase={phase} target={target} shares={shares} />

      <dl className="grid grid-cols-2 gap-x-4 text-sm">
        <div className="flex flex-col">
          <dt className="text-muted-foreground">Pays</dt>
          <dd className="truncate font-semibold">{recipient}</dd>
        </div>
        <div className="flex flex-col">
          <dt className="text-muted-foreground">Closes</dt>
          <dd className="font-semibold">{deadline}</dd>
        </div>
      </dl>
    </article>
  );
}
