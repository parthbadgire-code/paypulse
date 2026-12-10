import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import type { PoolPhase } from "@/lib/program/pool";

const PHASES: Record<
  PoolPhase,
  { label: string; variant: ComponentProps<typeof Badge>["variant"] }
> = {
  open: { label: "Collecting", variant: "secondary" },
  full: { label: "Full", variant: "default" },
  overdue: { label: "Past deadline", variant: "outline" },
  settled: { label: "Paid out", variant: "settled" },
  expired: { label: "Expired", variant: "expired" },
};

export function PoolStatusBadge({ phase }: { phase: PoolPhase }) {
  const { label, variant } = PHASES[phase];
  return <Badge variant={variant}>{label}</Badge>;
}
