import { cn } from "cn";
import { LockIcon } from "lucide-react";
import type { ReactNode } from "react";
import { ChatAvatar } from "@/components/chat/chat-avatar";

const CONTRIBUTORS = ["Sam", "Dev", "Priya", "Maya"];

/** Where the money can go: in from each wallet, then out one of two ways. */
export function VaultFlow() {
  return (
    <div className="flex flex-col items-center md:flex-row md:items-stretch">
      <Stop className="bg-muted md:w-56">
        <div className="flex *:not-first:-ml-2">
          {CONTRIBUTORS.map((name) => (
            <ChatAvatar key={name} name={name} className="ring-2 ring-muted" />
          ))}
        </div>
        <StopText
          title="Each wallet"
          body="Everyone pays in their own share."
        />
      </Stop>

      <Connector />

      <Stop className="bg-secondary text-secondary-foreground [--muted-foreground:rgb(255_255_255/0.72)] md:w-64">
        <LockIcon aria-hidden className="size-6" />
        <StopText
          title="The vault"
          body="Only the program can move what is in here. No person holds a key to it."
        />
      </Stop>

      <div className="flex flex-1 flex-col gap-3 max-md:w-full">
        <Exit>
          <Stop className="flex-1 bg-settled">
            <StopText
              title="Pool is full"
              body="All of it goes to the recipient."
            />
          </Stop>
        </Exit>
        <Exit delayed>
          <Stop className="flex-1 bg-expired">
            <StopText
              title="Deadline comes first"
              body="Each deposit goes back to the wallet it came from."
            />
          </Stop>
        </Exit>
      </div>
    </div>
  );
}

function Stop({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col justify-center gap-4 rounded-3xl p-6 [--muted-foreground:var(--ink)] max-md:w-full",
        className,
      )}
    >
      {children}
    </div>
  );
}

function StopText({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}

function Exit({
  delayed = false,
  children,
}: {
  delayed?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col items-center md:flex-row md:items-stretch">
      <Connector delayed={delayed} className={cn(delayed && "max-md:hidden")} />
      {children}
    </div>
  );
}

/** A line between two stops with a coin travelling along it on the beat. */
function Connector({
  delayed = false,
  className,
}: {
  delayed?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative block shrink-0 bg-foreground/25 max-md:h-8 max-md:w-0.5 md:h-0.5 md:w-12 md:self-center",
        className,
      )}
    >
      <span
        style={{ animationDelay: delayed ? "calc(var(--beat) * 2)" : "0s" }}
        className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-foreground opacity-0 motion-reduce:hidden max-md:left-1/2 max-md:animate-travel-y md:top-1/2 md:animate-travel-x"
      />
    </span>
  );
}
