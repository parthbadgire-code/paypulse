import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { ThreadStep } from "@/content/thread";
import { BEAT } from "@/lib/motion";

const BEAT_MS = BEAT * 1000;
/** Beats between one step landing and the next person starting to type. */
const PAUSE_BEATS = 1;
/** Beats a person spends typing before their step lands. */
const TYPING_BEATS = 2;
/** Beats the finished conversation stays up before it starts over. */
const HOLD_BEATS = 7;

interface PlaybackOptions {
  /** Steps already said when the conversation begins. */
  startAt?: number;
  /** Playback waits where it is while this is false. */
  playing: boolean;
  /**
   * Called when the finished conversation starts over. Leave it out to play
   * the conversation once and stop on the last step.
   */
  onRestart?: () => void;
}

function isTyped(step: ThreadStep): boolean {
  return step.kind !== "note" && step.side !== "out";
}

/**
 * Plays a scripted conversation on the interface tempo: typing dots, then the
 * step, then the next. With reduced motion it shows the whole conversation at
 * once.
 */
export function useThreadPlayback(
  steps: ThreadStep[],
  { startAt = 0, playing, onRestart }: PlaybackOptions,
) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(startAt);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    if (reducedMotion || !playing) return;
    const next = steps[visible];
    if (!next && !onRestart) return;

    let delay = HOLD_BEATS;
    let advance = () => {
      setVisible(startAt);
      onRestart?.();
    };
    if (next && isTyped(next) && !typing) {
      delay = PAUSE_BEATS;
      advance = () => setTyping(true);
    } else if (next) {
      delay = TYPING_BEATS;
      advance = () => {
        setTyping(false);
        setVisible(visible + 1);
      };
    }

    const timer = setTimeout(advance, delay * BEAT_MS);
    return () => clearTimeout(timer);
  }, [onRestart, playing, reducedMotion, startAt, steps, typing, visible]);

  if (reducedMotion) return { visible: steps.length, typingAuthor: null };

  const next = steps[visible];
  return {
    visible,
    typingAuthor: typing && next && "author" in next ? next.author : null,
  };
}
