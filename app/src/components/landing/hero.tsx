import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { hero } from "@/content/landing";
import { HeroThread } from "./hero-thread";

export function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl gap-x-12 gap-y-8 px-6 pt-6 pb-20 *:min-w-0 sm:gap-y-10 sm:pt-10 lg:grid-cols-[1.05fr_1fr] lg:items-end lg:px-10 lg:pt-14">
      <div className="flex flex-col gap-7 lg:pb-10">
        <h1 className="text-[clamp(3.25rem,8.2vw,6rem)] leading-[0.92] font-black tracking-[-0.035em]">
          {hero.title}
        </h1>
        <p className="max-w-[44ch] leading-relaxed sm:text-lg md:text-xl">
          {hero.lede}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild size="lg">
            <Link href={routes.create}>
              Start a pool
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="ghost" className="max-sm:px-2">
            <Link href={routes.howItWorks}>See how it works</Link>
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">{hero.footnote}</p>
      </div>
      <HeroThread />
    </section>
  );
}
