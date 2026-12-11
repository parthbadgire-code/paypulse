"use client";

import { cn } from "cn";
import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { BUBBLE_SPRING } from "@/lib/motion";

/**
 * A conversation. Items present on first render appear in place; items added
 * later arrive like a new message and push the older ones up.
 */
export function Thread({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <ol className={cn("flex flex-col gap-2.5", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        {children}
      </AnimatePresence>
    </ol>
  );
}

type Alignment = "start" | "end" | "center";

const ALIGNMENT: Record<Alignment, { className: string; originX: number }> = {
  start: { className: "justify-start", originX: 0 },
  end: { className: "justify-end", originX: 1 },
  center: { className: "justify-center", originX: 0.5 },
};

/** One row of a thread. Give it a stable `key`. */
export function ThreadItem({
  align = "start",
  children,
}: {
  align?: Alignment;
  children: ReactNode;
}) {
  const { className, originX } = ALIGNMENT[align];

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 16, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={BUBBLE_SPRING}
      style={{ originX, originY: 1 }}
      className={cn("flex", className)}
    >
      {children}
    </motion.li>
  );
}
