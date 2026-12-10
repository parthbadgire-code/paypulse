"use client";

import { useInView } from "motion/react";
import { useReducer, useRef } from "react";
import { HERO_THREAD_START, heroThreads, villaPool } from "@/content/landing";
import { poolStateAt } from "@/content/thread";
import { usePageField } from "@/hooks/use-page-field";
import { useThreadPlayback } from "@/hooks/use-thread-playback";
import { ExampleThread } from "./example-thread";
import { ExampleLabel } from "./section";

/**
 * The conversation that plays itself: people chip in on the beat and the pool
 * closes. It alternates between the two endings, and the whole page turns
 * green when the host is paid or amber when the deadline wins.
 */
export function HeroThread() {
  const frame = useRef<HTMLDivElement>(null);
  const onScreen = useInView(frame, { amount: 0.15 });
  const [round, nextRound] = useReducer((count: number) => count + 1, 0);
  const steps = heroThreads[round % heroThreads.length];
  const { visible, typingAuthor } = useThreadPlayback(steps, {
    startAt: HERO_THREAD_START,
    playing: onScreen,
    onRestart: nextRound,
  });

  const { phase } = poolStateAt(steps, visible);
  const closed = phase === "settled" || phase === "expired" ? phase : null;
  usePageField(onScreen ? closed : null);

  return (
    <div ref={frame} className="flex flex-col gap-3">
      <div className="flex h-[34rem] flex-col justify-end overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_3rem)] lg:h-[40rem]">
        <ExampleThread
          steps={steps}
          pool={villaPool}
          visible={visible}
          typingAuthor={typingAuthor}
        />
      </div>
      <ExampleLabel className="text-center" />
    </div>
  );
}
