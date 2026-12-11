"use client";

import { useMotionValueEvent, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { VALUE_SPRING } from "@/lib/motion";
import { formatUsdc, usdc } from "@/lib/usdc";

/** A USDC amount that counts to each new value instead of jumping. */
export function AnimatedUsdc({ amount }: { amount: bigint }) {
  const reducedMotion = useReducedMotion();
  const spring = useSpring(Number(amount), VALUE_SPRING);
  const [shown, setShown] = useState(amount);

  useEffect(() => {
    if (reducedMotion) spring.jump(Number(amount));
    else spring.set(Number(amount));
  }, [amount, reducedMotion, spring]);

  // While counting, show whole dollars; land on the exact amount.
  useMotionValueEvent(spring, "change", (value) => {
    const settled = Math.abs(value - Number(amount)) < Number(usdc(1)) / 2;
    setShown(settled ? amount : usdc(Math.round(value / Number(usdc(1)))));
  });

  return <span className="amount">{formatUsdc(shown)}</span>;
}
