import { Reveal } from "@/components/motion/reveal";
import { guarantee } from "@/content/landing";
import { Section, SectionLede, SectionTitle } from "./section";
import { VaultFlow } from "./vault-flow";

/** Why nobody has to be trusted: where deposits sit and the only ways out. */
export function Guarantee() {
  return (
    <Section id="guarantee" tone="paper" className="flex flex-col gap-14">
      <div className="flex flex-col gap-6">
        <SectionTitle>{guarantee.title}</SectionTitle>
        <SectionLede>{guarantee.lede}</SectionLede>
      </div>

      <Reveal>
        <VaultFlow />
      </Reveal>

      <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1.4fr_1fr]">
        <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {guarantee.facts.map((fact, index) => (
            <Reveal
              key={fact.term}
              delay={index / 2}
              className="flex flex-col gap-1.5"
            >
              <dt className="font-heading text-xl font-bold">{fact.term}</dt>
              <dd className="leading-relaxed text-muted-foreground">
                {fact.detail}
              </dd>
            </Reveal>
          ))}
        </dl>

        <Reveal className="flex flex-col gap-4 rounded-3xl bg-muted p-6">
          <h3 className="text-xl font-bold">{guarantee.limits.title}</h3>
          <ul className="flex list-disc flex-col gap-3 pl-5 leading-relaxed text-muted-foreground marker:text-foreground">
            {guarantee.limits.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Reveal>
      </div>
    </Section>
  );
}
