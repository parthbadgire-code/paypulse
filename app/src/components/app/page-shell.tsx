import { cn } from "cn";
import type { ReactNode } from "react";

/** The column every app screen sits in. */
export function PageShell({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 pt-8 pb-16 sm:pt-12",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-4xl leading-none font-extrabold tracking-[-0.03em] sm:text-5xl">
      {children}
    </h1>
  );
}
