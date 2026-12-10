import { cn } from "cn";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { avatarTone } from "@/lib/avatar";

/** A person's initials on a fill that stays the same for the same name. */
export function ChatAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <Avatar className={cn("size-8", className)}>
      <AvatarFallback
        className={cn("text-xs font-semibold uppercase", avatarTone(name))}
      >
        {name.slice(0, 2)}
      </AvatarFallback>
    </Avatar>
  );
}
