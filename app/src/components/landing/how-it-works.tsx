import { cn } from "cn";
import { SystemNote } from "@/components/chat/system-note";
import { Reveal } from "@/components/motion/reveal";
import { howItWorks, villaPool } from "@/content/landing";
import type { ThreadStep } from "@/content/thread";
import { PlayedThread } from "./played-thread";
import { ExampleLabel, Section, SectionTitle } from "./section";

const { steps, endings } = howItWorks;

/** The pool's life as a conversation: open, fund, then one of two endings. */
export function HowItWorks() {
  return (
    <Section id="how-it-works">
      <SectionTitle>{howItWorks.title}</SectionTitle>

      <ol className="mt-14 flex flex-col gap-14">
        {steps.map((step) => (
          <li key={step.title} className="flex flex-col gap-8">
            <div className="flex justify-center">
              <SystemNote>{step.when}</SystemNote>
            </div>
            <div className="grid gap-x-16 gap-y-6 *:min-w-0 lg:grid-cols-2 lg:items-center">
              <Reveal>
                <StepText title={step.title} body={step.body} />
              </Reveal>
              <PlayedThread steps={step.thread} pool={villaPool} />
            </div>
          </li>
        ))}

        <li className="flex flex-col gap-8">
          <div className="flex justify-center">
            <SystemNote>Friday, 6:00 PM</SystemNote>
          </div>
          <div className="grid gap-3 *:min-w-0 lg:grid-cols-2">
            <Ending tone="settled" {...endings.settled} />
            <Ending tone="expired" {...endings.expired} />
          </div>
        </li>
      </ol>
      <ExampleLabel className="mt-6 text-center" />
    </Section>
  );
}

function StepText({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex max-w-[46ch] flex-col gap-3">
      <h3 className="text-3xl font-bold tracking-tight md:text-4xl">{title}</h3>
      <p className="text-lg leading-relaxed text-muted-foreground">{body}</p>
    </div>
  );
}

const ENDING_TONES = {
  settled: "bg-settled",
  expired: "bg-expired",
} as const;

/** One of the two ways a pool can close, on the color the page turns for it. */
function Ending({
  tone,
  title,
  body,
  thread,
  earlierShares,
}: {
  tone: keyof typeof ENDING_TONES;
  title: string;
  body: string;
  thread: ThreadStep[];
  earlierShares: bigint[];
}) {
  return (
    <Reveal
      delay={tone === "expired" ? 0.5 : 0}
      className={cn(
        "flex flex-col gap-8 rounded-[2.5rem] p-5 [--muted-foreground:var(--ink)] md:p-10",
        ENDING_TONES[tone],
      )}
    >
      <StepText title={title} body={body} />
      <PlayedThread
        steps={thread}
        pool={villaPool}
        earlierShares={earlierShares}
      />
    </Reveal>
  );
}
