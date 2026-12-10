import { cn } from "cn";
import type { ReactNode } from "react";
import { type BubbleSide } from "./bubble";
import { ChatAvatar } from "./chat-avatar";

interface MessageProps {
  /** Who sent it. Names the avatar and, for incoming messages, the label above. */
  author: string;
  side?: BubbleSide;
  /** Small line under the message, such as a time or a read receipt. */
  meta?: ReactNode;
  children: ReactNode;
}

/** A sender's avatar and name around whatever they sent. */
export function Message({ author, side = "in", meta, children }: MessageProps) {
  const outgoing = side === "out";

  return (
    <div
      className={cn(
        "flex max-w-full items-end gap-2 sm:max-w-[88%]",
        outgoing && "flex-row-reverse",
      )}
    >
      <ChatAvatar name={author} />
      <div
        className={cn(
          "flex min-w-0 flex-col gap-1",
          outgoing ? "items-end" : "items-start",
        )}
      >
        {!outgoing && (
          <span className="px-3 text-xs font-medium text-muted-foreground">
            {author}
          </span>
        )}
        {children}
        {meta && (
          <span className="px-3 text-xs text-muted-foreground">{meta}</span>
        )}
      </div>
    </div>
  );
}
