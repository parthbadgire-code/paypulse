import type { ComponentProps } from "react";
import { Badge } from "@/components/ui/badge";
import { phaseLabels } from "@/content/pool";
import type { PoolPhase } from "@/lib/program/pool";

const VARIANTS: Record<PoolPhase, ComponentProps<typeof Badge>["variant"]> = {
  open: "secondary",
  full: "default",
  overdue: "outline",
  settled: "settled",
  expired: "expired",
  cancelled: "outline",
};

export function PoolStatusBadge({ phase }: { phase: PoolPhase }) {
  return <Badge variant={VARIANTS[phase]}>{phaseLabels[phase]}</Badge>;
}
