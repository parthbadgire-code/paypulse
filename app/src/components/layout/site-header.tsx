import Link from "next/link";
import { Button } from "@/components/ui/button";
import { WalletButton } from "@/components/wallet/wallet-button";
import { navigation, routes } from "@/config/site";
import { MobileMenu } from "./mobile-menu";
import { PinnedRule } from "./pinned-rule";
import { Wordmark } from "./wordmark";

/**
 * The bar and, under it, the pinned rule. The rule stays stuck to the top on
 * every screen; the bar stays with it once there is room for both.
 */
export function SiteHeader() {
  return (
    <>
      <header className="z-40 on-field px-4 pt-3 sm:sticky sm:top-0">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 rounded-full bg-card pr-2 pl-5">
          <Wordmark />
          <nav aria-label="Main" className="flex items-center gap-1">
            {navigation.map((item) => (
              <Button
                key={item.href}
                asChild
                variant="ghost"
                className="max-sm:hidden"
              >
                <Link href={item.href}>{item.label}</Link>
              </Button>
            ))}
            <Button asChild className="max-sm:hidden">
              <Link href={routes.create}>Start a pool</Link>
            </Button>
            <WalletButton />
            <MobileMenu />
          </nav>
        </div>
      </header>
      <div className="sticky top-0 z-40 px-4 py-2 sm:top-[4.25rem]">
        {/* The field continues behind the rule, then fades into the page. */}
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 -bottom-3 -z-10 on-field [mask-image:linear-gradient(to_bottom,black_calc(100%-0.75rem),transparent)]"
        />
        <PinnedRule />
      </div>
    </>
  );
}
