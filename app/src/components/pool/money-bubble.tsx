import { Bubble, type BubbleSide } from "@/components/chat/bubble";
import { formatUsdc } from "@/lib/usdc";

/** Money moving, said the way a message would say it. */
export function MoneyBubble({
  amount,
  caption,
  side = "in",
}: {
  amount: bigint;
  /** What the money did, such as "into the pool". */
  caption: string;
  side?: BubbleSide;
}) {
  return (
    <Bubble
      side={side}
      className="flex flex-wrap items-baseline gap-x-2 whitespace-nowrap"
    >
      <span className="amount font-heading text-xl font-bold">
        {formatUsdc(amount)} USDC
      </span>
      <span className="text-sm opacity-75">{caption}</span>
    </Bubble>
  );
}
