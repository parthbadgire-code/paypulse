import { cn } from "cn";
import type { ReactNode } from "react";

type Tone = "field" | "ink" | "paper";

/** A band of the page. Every tone but `field` is drawn as one large bubble. */
const TONES: Record<Tone, string> = {
  field: "",
  ink: "mx-3 rounded-[2.5rem] bg-secondary text-secondary-foreground [--muted-foreground:rgb(255_255_255/0.72)]",
  paper: "mx-3 rounded-[2.5rem] bg-card text-card-foreground",
};

export function Section({
  id,
  tone = "field",
  className,
  children,
}: {
  id?: string;
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={TONES[tone]}>
      <div
        className={cn(
          "mx-auto max-w-6xl px-6 py-20 md:py-28 lg:px-10",
          className,
        )}
      >
        {children}
      </div>
    </section>
  );
}

export function SectionTitle({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <h2
      className={cn(
        "max-w-[20ch] text-4xl leading-[0.98] font-extrabold tracking-[-0.03em] md:text-6xl",
        className,
      )}
    >
      {children}
    </h2>
  );
}

export function SectionLede({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      className={cn(
        "max-w-[58ch] text-lg leading-relaxed text-muted-foreground md:text-xl",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** Marks an authored conversation so nobody takes it for a real one. */
export function ExampleLabel({ className }: { className?: string }) {
  return (
    <p className={cn("text-xs font-medium text-muted-foreground", className)}>
      Example conversation
    </p>
  );
}
