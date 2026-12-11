"use client";

import "lenis/dist/lenis.css";
import { ReactLenis } from "lenis/react";
import { MotionConfig, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/**
 * Lenis smooth scrolling for the whole page. People who ask their system for
 * reduced motion get native scrolling and no transform animations.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();

  return (
    <MotionConfig reducedMotion="user">
      {reducedMotion ? (
        children
      ) : (
        <ReactLenis root options={{ lerp: 0.12, anchors: true }}>
          {children}
        </ReactLenis>
      )}
    </MotionConfig>
  );
}
