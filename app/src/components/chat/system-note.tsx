import { cn } from "cn";
import type { ReactNode } from "react";

type Tone = "neutral" | "settled" | "expired";

const DOTS: Record<Tone, string | null> = {
  neutral: null,
  settled: "bg-settled",
  expired: "bg-expired",
};

/** Something the pool did, as opposed to something a person said. */
export function SystemNote({
  tone = "neutral",
  children,
}: {
  tone?: Tone;
  children: ReactNode;
}) {
  const dot = DOTS[tone];

  return (
    <p
      className={cn(
        "flex items-center gap-2 rounded-full px-3.5 py-1.5 text-center text-xs font-medium",
        dot
          ? "bg-secondary text-secondary-foreground"
          : "bg-foreground/10 text-foreground",
      )}
    >
      {dot && <span aria-hidden className={cn("size-2 rounded-full", dot)} />}
      {children}
    </p>
  );
}
