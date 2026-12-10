import { cn } from "cn";
import type { ComponentProps } from "react";

export type BubbleSide = "in" | "out";

const SIDES: Record<BubbleSide, string> = {
  in: "rounded-bl-md bg-card text-card-foreground",
  out: "rounded-br-md bg-secondary text-secondary-foreground",
};

/** A message surface. The tight corner points at whoever sent it. */
export function Bubble({
  side = "in",
  className,
  ...props
}: ComponentProps<"div"> & { side?: BubbleSide }) {
  return (
    <div
      className={cn(
        "rounded-3xl px-4 py-2.5 text-[0.9375rem] leading-snug",
        SIDES[side],
        className,
      )}
      {...props}
    />
  );
}
