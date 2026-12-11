"use client";

import { CalendarPlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { poolActions } from "@/content/pool";
import { toCalendarFile } from "@/lib/calendar";
import type { Pool } from "@/lib/program/pool";

/** Downloads the pool's deadline as a calendar event with reminders. */
export function CalendarButton({
  pool,
  closesAt,
}: {
  pool: Pool;
  /** Unix seconds on this device's clock. */
  closesAt: number;
}) {
  const download = () => {
    const file = toCalendarFile({
      uid: `${pool.address.toBase58()}@paypulse`,
      at: closesAt,
      summary: poolActions.calendar.summary(pool.title),
      description: poolActions.calendar.description,
      url: window.location.href,
    });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([file], { type: "text/calendar" }),
    );
    link.download = "paypulse-pool.ics";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <Button variant="outline" size="sm" onClick={download}>
      <CalendarPlusIcon data-icon="inline-start" />
      {poolActions.calendar.label}
    </Button>
  );
}
