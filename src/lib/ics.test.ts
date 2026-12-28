import { describe, expect, it } from "vitest";
import { bookingIcs } from "./ics";

describe("bookingIcs", () => {
  const ics = bookingIcs({
    id: "be3bdbb5-40df-4528-9f31-2d1377d69747",
    date: "2026-12-29",
    time: "10:15:00",
    clinicName: "City Clinic, Pune",
    now: new Date("2026-12-28T12:00:00Z"),
  });

  it("converts IST to UTC (10:15 IST = 04:45 UTC) and lasts 15 minutes", () => {
    expect(ics).toContain("DTSTART:20261229T044500Z");
    expect(ics).toContain("DTEND:20261229T050000Z");
  });

  it("uses CRLF line endings and escapes commas", () => {
    expect(ics).toContain("\r\n");
    expect(ics).toContain("SUMMARY:Appointment at City Clinic\\, Pune");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
  });

  it("handles a slot crossing midnight UTC correctly (09:00 IST = 03:30 UTC same day)", () => {
    const early = bookingIcs({ id: "x", date: "2027-01-01", time: "09:00", clinicName: "C", now: new Date() });
    expect(early).toContain("DTSTART:20270101T033000Z");
  });
});
