import Link from "next/link";
import { routes, site } from "@/config/site";

/** The text logo. Its dot beats on the interface tempo. */
export function Wordmark() {
  return (
    <Link
      href={routes.home}
      className="flex items-center gap-1.5 font-heading text-xl font-extrabold tracking-tight"
    >
      {site.name}
      <span
        aria-hidden
        className="size-2 rounded-full bg-primary motion-safe:animate-beat max-[22rem]:hidden"
      />
    </Link>
  );
}
