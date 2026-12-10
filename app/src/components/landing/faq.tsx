import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { faq } from "@/content/landing";
import { Section, SectionTitle } from "./section";

export function Faq() {
  return (
    <Section
      id="faq"
      className="grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.3fr]"
    >
      <SectionTitle className="lg:sticky lg:top-36 lg:self-start">
        {faq.title}
      </SectionTitle>
      <Accordion type="single" collapsible>
        {faq.items.map((item) => (
          <AccordionItem key={item.question} value={item.question}>
            <AccordionTrigger>{item.question}</AccordionTrigger>
            <AccordionContent>{item.answer}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Section>
  );
}
