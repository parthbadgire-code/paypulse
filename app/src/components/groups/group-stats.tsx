import {
  SquareLock02Icon,
  SquareUnlock02Icon,
  UserMultiple02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import NumberFlow from "@number-flow/react";
import type { ReactNode } from "react";
import type { Pool } from "@/lib/program/pool";

/** How many people are in a group, and how its pools stand. */
export function GroupStats({
  members,
  pools,
}: {
  /** Left out until it is known. */
  members?: number;
  pools: Pool[];
}) {
  const open = pools.filter((pool) => pool.status === "funding").length;

  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {members !== undefined && (
        <Stat icon={UserMultiple02Icon}>
          <NumberFlow value={members} />
          {/* The icon says it where three words do not fit on one line. */}
          <span className="max-sm:sr-only">
            {members === 1 ? " member" : " members"}
          </span>
        </Stat>
      )}
      <Stat icon={SquareUnlock02Icon}>
        <NumberFlow value={open} /> open
      </Stat>
      <Stat icon={SquareLock02Icon}>
        <NumberFlow value={pools.length - open} /> closed
      </Stat>
    </ul>
  );
}

function Stat({
  icon,
  children,
}: {
  icon: IconSvgElement;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-1.5">
      <HugeiconsIcon icon={icon} size={18} aria-hidden />
      <span>{children}</span>
    </li>
  );
}
