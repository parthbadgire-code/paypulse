"use client";

import { cn } from "cn";
import { useAnimate, useInView, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useLayoutEffect } from "react";
import { BEAT, EASE_OUT_EXPO } from "@/lib/motion";

const HIDDEN = { opacity: 0, transform: "translateY(1.5rem)" };
const SHOWN = { opacity: 1, transform: "translateY(0rem)" };

/**
 * Brings content in as it scrolls into view. Content is visible by default:
 * it is only hidden once the browser confirms it starts below the fold, so
 * nothing depends on this script to be readable.
 */
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  /** Beats to wait after entering view, for staggering siblings in rhythm. */
  delay?: number;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const inView = useInView(scope, { once: true, margin: "0px 0px -15% 0px" });
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const element = scope.current;
    if (reducedMotion || !element) return;
    if (element.getBoundingClientRect().top > window.innerHeight) {
      Object.assign(element.style, HIDDEN);
    }
  }, [reducedMotion, scope]);

  useEffect(() => {
    if (!inView || reducedMotion) return;
    animate(scope.current, SHOWN, {
      duration: BEAT * 1.5,
      delay: delay * BEAT,
      ease: EASE_OUT_EXPO,
    });
  }, [animate, delay, inView, reducedMotion, scope]);

  return (
    <div ref={scope} className={cn(className)}>
      {children}
    </div>
  );
}
