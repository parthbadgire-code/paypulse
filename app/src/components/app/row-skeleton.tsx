import { Skeleton } from "@/components/ui/skeleton";

/** Stands in for a list of rows while it loads. */
export function RowSkeleton({ label }: { label: string }) {
  return (
    <div aria-label={label} className="flex flex-col gap-2">
      {[0, 1, 2].map((row) => (
        <Skeleton key={row} className="h-24 rounded-3xl bg-foreground/10" />
      ))}
    </div>
  );
}
