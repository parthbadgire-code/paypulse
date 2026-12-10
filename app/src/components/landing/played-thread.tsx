"use client";

import { useInView } from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import type { ExamplePool, ThreadStep } from "@/content/thread";
import { useThreadPlayback } from "@/hooks/use-thread-playback";
import { ExampleThread } from "./example-thread";

interface PlayedThreadProps {
  steps: ThreadStep[];
  pool: ExamplePool;
  earlierShares?: bigint[];
}

/**
 * An example conversation that plays once, on the beat, when it scrolls into
 * view. A thread that is already on screen when the page loads is shown whole,
 * so nothing depends on this script to be readable.
 */
export function PlayedThread({
  steps,
  pool,
  earlierShares,
}: PlayedThreadProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [startsBelowFold, setStartsBelowFold] = useState(false);
  const seen = useInView(frame, { once: true, amount: 0.5 });
  const playback = useThreadPlayback(steps, {
    playing: startsBelowFold && seen,
  });

  useLayoutEffect(() => {
    const top = frame.current?.getBoundingClientRect().top ?? 0;
    setStartsBelowFold(top > window.innerHeight);
  }, []);

  const { visible, typingAuthor } = startsBelowFold
    ? playback
    : { visible: steps.length, typingAuthor: null };

  return (
    <div
      ref={frame}
      className="grid grid-cols-[minmax(0,1fr)] *:[grid-area:1/1]"
    >
      {/* Holds the finished height so the page never jumps while it plays. */}
      <div aria-hidden inert className="invisible">
        <ExampleThread
          steps={steps}
          pool={pool}
          earlierShares={earlierShares}
        />
      </div>
      <ExampleThread
        steps={steps}
        pool={pool}
        earlierShares={earlierShares}
        visible={visible}
        typingAuthor={typingAuthor}
      />
    </div>
  );
}
