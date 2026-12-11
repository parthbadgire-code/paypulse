import { Fragment } from "react";
import { ChatWindow } from "@/components/chat/chat-window";
import { Reveal } from "@/components/motion/reveal";
import { Separator } from "@/components/ui/separator";
import { problem, problemThread } from "@/content/landing";
import { ExampleThread } from "./example-thread";
import { ExampleLabel, Section, SectionLede, SectionTitle } from "./section";

/** What goes wrong when a person holds the group's money. */
export function Problem() {
  return (
    <Section
      id="why"
      tone="ink"
      className="grid gap-x-16 gap-y-12 *:min-w-0 lg:grid-cols-[1.1fr_1fr] lg:items-center"
    >
      <div className="flex flex-col gap-6">
        <SectionTitle>{problem.title}</SectionTitle>
        <SectionLede>{problem.lede}</SectionLede>
        <dl className="mt-4 flex flex-col">
          {problem.failures.map((failure, index) => (
            <Fragment key={failure.title}>
              <Separator className="bg-secondary-foreground/20" />
              <Reveal
                delay={index / 2}
                className="grid gap-1 py-5 sm:grid-cols-[13rem_1fr] sm:gap-6"
              >
                <dt className="font-heading text-lg font-bold">
                  {failure.title}
                </dt>
                <dd className="text-muted-foreground">{failure.body}</dd>
              </Reveal>
            </Fragment>
          ))}
        </dl>
      </div>

      <Reveal className="flex flex-col gap-3">
        <ChatWindow
          title={problem.chat.title}
          subtitle={problem.chat.members}
          className="min-h-[28rem] [--muted-foreground:#37305c]"
        >
          <ExampleThread steps={problemThread} typingAuthor="Rob" />
        </ChatWindow>
        <ExampleLabel className="text-center" />
      </Reveal>
    </Section>
  );
}
