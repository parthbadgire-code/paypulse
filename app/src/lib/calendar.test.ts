import { describe, expect, it } from "vitest";
import { toCalendarFile } from "./calendar";

const file = toCalendarFile({
  uid: "pool-1@paypulse",
  // 2026-12-12 18:00:00 UTC
  at: 1797098400,
  summary: "“Villa; May, 2027” pool closes",
  description: "Last moment to pay in.",
  url: "https://paypulse.example/pool/abc",
});
const lines = file.split("\r\n");

describe("toCalendarFile", () => {
  it("is one event inside one calendar, ending every line with CRLF", () => {
    expect(lines.at(0)).toBe("BEGIN:VCALENDAR");
    expect(lines.at(-2)).toBe("END:VCALENDAR");
    expect(lines.at(-1)).toBe("");
    expect(lines.filter((line) => line === "BEGIN:VEVENT")).toHaveLength(1);
  });

  it("puts the moment in UTC with no duration", () => {
    expect(lines).toContain("DTSTART:20261212T180000Z");
    expect(lines).toContain("DTEND:20261212T180000Z");
  });

  it("reminds a day and an hour ahead", () => {
    expect(lines).toContain("TRIGGER:-P1D");
    expect(lines).toContain("TRIGGER:-PT1H");
  });

  it("escapes the characters iCalendar reserves", () => {
    expect(lines).toContain("SUMMARY:“Villa\\; May\\, 2027” pool closes");
  });

  it("keeps the identifier and the link, so importing twice updates the event", () => {
    expect(lines).toContain("UID:pool-1@paypulse");
    expect(lines).toContain("URL:https://paypulse.example/pool/abc");
  });
});
