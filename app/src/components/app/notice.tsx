import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

interface NoticeProps {
  icon: LucideIcon;
  title: string;
  body: ReactNode;
  /** What to do about it. */
  children?: ReactNode;
}

/** Fills the place of something that is not there, and says what to do next. */
export function Notice({ icon: Icon, title, body, children }: NoticeProps) {
  return (
    <Empty className="rounded-3xl bg-foreground/8 py-14">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{body}</EmptyDescription>
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  );
}
