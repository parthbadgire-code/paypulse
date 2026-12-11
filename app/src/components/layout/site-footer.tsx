import Link from "next/link";
import { cluster } from "@/config/cluster";
import { navigation, routes } from "@/config/site";
import { explorerUrl } from "@/lib/explorer";
import { PROGRAM_ID } from "@/lib/program/client";
import { Wordmark } from "./wordmark";

const links = [...navigation, { label: "Start a pool", href: routes.create }];

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-secondary text-secondary-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-12 md:flex-row md:justify-between">
        <div className="flex max-w-sm flex-col gap-3">
          <Wordmark />
          <p className="text-sm text-secondary-foreground/75">
            A Turbin3 capstone project. The program has not been audited and
            runs on {cluster.label.toLowerCase()} only, so nothing here is real
            money yet.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-col gap-2 text-sm">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:underline">
              {link.label}
            </Link>
          ))}
        </nav>
        <dl className="flex flex-col gap-1 text-sm">
          <dt className="text-secondary-foreground/75">
            Program on {cluster.label}
          </dt>
          <dd>
            <a
              href={explorerUrl("address", PROGRAM_ID.toBase58())}
              target="_blank"
              rel="noreferrer"
              className="font-mono text-xs break-all underline"
            >
              {PROGRAM_ID.toBase58()}
            </a>
          </dd>
        </dl>
      </div>
    </footer>
  );
}
