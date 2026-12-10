import type { ReactNode } from "react";

/** The bar at the foot of a pool, where a chat keeps its message box. */
export function ComposerBar({
  preview,
  children,
}: {
  /** What the action will do, said before the wallet asks to sign. */
  preview: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="sticky bottom-4 flex flex-col gap-3 rounded-4xl bg-card p-4 text-card-foreground">
      {children}
      <p className="px-1 text-sm leading-relaxed text-muted-foreground">
        {preview}
      </p>
    </div>
  );
}
