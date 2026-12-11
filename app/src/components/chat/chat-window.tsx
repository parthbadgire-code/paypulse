import { cn } from "cn";
import type { ReactNode } from "react";
import { ChatAvatar } from "./chat-avatar";

/** A conversation in its own frame, with the group's name on top. */
export function ChatWindow({
  title,
  subtitle,
  className,
  children,
}: {
  title: string;
  subtitle?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-3xl bg-background text-foreground",
        className,
      )}
    >
      <div className="flex items-center gap-3 bg-foreground/8 px-5 py-3">
        <ChatAvatar name={title} />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{title}</span>
          {subtitle && (
            <span className="truncate text-xs text-muted-foreground">
              {subtitle}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-end p-5">{children}</div>
    </div>
  );
}
