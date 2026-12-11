interface CalendarEvent {
  /** Stable identifier, so importing twice updates the event instead of duplicating it. */
  uid: string;
  /** Unix seconds on this device's clock. */
  at: number;
  summary: string;
  description: string;
  url: string;
}

const REMINDERS = ["-P1D", "-PT1H"];

/** A one-moment event with reminders a day and an hour ahead, as an iCalendar file. */
export function toCalendarFile(event: CalendarEvent): string {
  const at = timestamp(event.at);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PayPulse//Pool deadline//EN",
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${timestamp(Date.now() / 1000)}`,
    `DTSTART:${at}`,
    `DTEND:${at}`,
    `SUMMARY:${escapeText(event.summary)}`,
    `DESCRIPTION:${escapeText(`${event.description} ${event.url}`)}`,
    `URL:${event.url}`,
    ...REMINDERS.flatMap((trigger) => [
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `TRIGGER:${trigger}`,
      `DESCRIPTION:${escapeText(event.summary)}`,
      "END:VALARM",
    ]),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.join("\r\n")}\r\n`;
}

/** "20261212T180000Z" */
function timestamp(unixSeconds: number): string {
  return `${new Date(unixSeconds * 1000)
    .toISOString()
    .replace(/[-:]/g, "")
    .slice(0, 15)}Z`;
}

function escapeText(text: string): string {
  return text.replace(/[\\;,]/g, (char) => `\\${char}`).replace(/\n/g, "\\n");
}
