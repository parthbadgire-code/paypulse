import { Bubble } from "./bubble";

const DOT_DELAYS = ["0s", "calc(var(--beat) / 4)", "calc(var(--beat) / 2)"];

/** Three dots bouncing on the beat while someone writes. */
export function TypingIndicator() {
  return (
    <Bubble aria-label="Typing" className="flex items-center gap-1 py-3.5">
      {DOT_DELAYS.map((delay) => (
        <span
          key={delay}
          aria-hidden
          style={{ animationDelay: delay }}
          className="size-1.5 rounded-full bg-current opacity-45 motion-safe:animate-typing"
        />
      ))}
    </Bubble>
  );
}
