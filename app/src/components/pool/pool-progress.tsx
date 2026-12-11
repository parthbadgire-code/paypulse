"use client";

import { cn } from "cn";
import { motion } from "motion/react";
import { VALUE_SPRING } from "@/lib/motion";
import type { PoolPhase } from "@/lib/program/pool";

const FILLS: Record<PoolPhase, string> = {
  open: "bg-foreground",
  full: "bg-foreground",
  overdue: "bg-foreground",
  settled: "bg-settled",
  expired: "bg-expired",
  cancelled: "bg-foreground",
};

interface PoolProgressProps {
  phase: PoolPhase;
  target: bigint;
  /** What each contributor has put in. One segment of the bar per entry. */
  shares: bigint[];
}

/** The pool as a bar that every contribution re-divides. */
export function PoolProgress({ phase, target, shares }: PoolProgressProps) {
  const raised = shares.reduce((sum, share) => sum + share, 0n);
  const percent = (amount: bigint) =>
    target === 0n ? 0 : (Number(amount) / Number(target)) * 100;

  return (
    <div
      role="progressbar"
      aria-label="Collected so far"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent(raised))}
      className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-foreground/10"
    >
      {shares.map((share, index) => (
        <motion.div
          key={index}
          initial={false}
          animate={{ width: `${percent(share)}%` }}
          transition={VALUE_SPRING}
          className={cn("h-full rounded-[2px]", FILLS[phase])}
        />
      ))}
    </div>
  );
}
