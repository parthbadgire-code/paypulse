import { PinIcon } from "lucide-react";
import { site } from "@/config/site";

/** The product's one rule, pinned like a message at the top of a chat. */
export function PinnedRule() {
  return (
    <p className="mx-auto flex w-fit max-w-full items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-xs font-medium text-secondary-foreground sm:text-sm">
      <PinIcon aria-hidden className="size-3.5 shrink-0" />
      {site.rule}
    </p>
  );
}
