import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { closing } from "@/content/landing";
import { Section, SectionLede, SectionTitle } from "./section";

export function Closing() {
  return (
    <Section className="flex flex-col items-start gap-8">
      <SectionTitle className="max-w-[18ch]">{closing.title}</SectionTitle>
      <SectionLede>{closing.lede}</SectionLede>
      <div className="flex flex-wrap gap-2">
        <Button asChild size="lg">
          <Link href={routes.create}>
            Start a pool
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href={routes.pools}>Browse open pools</Link>
        </Button>
      </div>
    </Section>
  );
}
