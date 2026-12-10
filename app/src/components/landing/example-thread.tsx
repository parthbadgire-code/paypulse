"use client";

import { Bubble } from "@/components/chat/bubble";
import { Message } from "@/components/chat/message";
import { SystemNote } from "@/components/chat/system-note";
import { Thread, ThreadItem } from "@/components/chat/thread";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import { MoneyBubble } from "@/components/pool/money-bubble";
import { PoolCard } from "@/components/pool/pool-card";
import {
  type ExamplePool,
  poolStateAt,
  type ThreadStep,
} from "@/content/thread";

interface ExampleThreadProps {
  steps: ThreadStep[];
  /** The pool the conversation is about. Needed when a step shows it. */
  pool?: ExamplePool;
  /** How many steps have been said so far. Defaults to all of them. */
  visible?: number;
  /** Shows this person typing after the last visible step. */
  typingAuthor?: string | null;
  /** Deposits made before this conversation starts, for a pool shown mid-way. */
  earlierShares?: bigint[];
  className?: string;
}

/** An authored conversation drawn with the same parts as a real pool thread. */
export function ExampleThread({
  steps,
  pool,
  visible = steps.length,
  typingAuthor,
  earlierShares = [],
  className,
}: ExampleThreadProps) {
  const { phase, shares } = poolStateAt(steps, visible);

  return (
    <Thread className={className}>
      {steps.slice(0, visible).map((step) => (
        <ThreadItem key={step.id} align={alignment(step)}>
          {step.kind === "note" ? (
            <SystemNote tone={step.tone}>{step.text}</SystemNote>
          ) : (
            <Message author={step.author} side={step.side} meta={metaOf(step)}>
              {step.kind === "message" && (
                <Bubble side={step.side}>{step.text}</Bubble>
              )}
              {step.kind === "pool" && pool && (
                <PoolCard
                  title={pool.title}
                  phase={phase}
                  target={pool.target}
                  shares={[...earlierShares, ...shares]}
                  recipient={pool.recipient}
                  deadline={pool.deadline}
                />
              )}
              {step.kind === "deposit" && (
                <MoneyBubble
                  side={step.side}
                  amount={step.amount}
                  caption="into the pool"
                />
              )}
              {step.kind === "refund" && (
                <MoneyBubble
                  side={step.side}
                  amount={step.amount}
                  caption="back to their wallet"
                />
              )}
            </Message>
          )}
        </ThreadItem>
      ))}
      {typingAuthor && (
        <ThreadItem key="typing">
          <Message author={typingAuthor}>
            <TypingIndicator />
          </Message>
        </ThreadItem>
      )}
    </Thread>
  );
}

function alignment(step: ThreadStep) {
  if (step.kind === "note") return "center";
  return step.side === "out" ? "end" : "start";
}

function metaOf(step: ThreadStep) {
  return step.kind === "message" ? step.meta : undefined;
}
