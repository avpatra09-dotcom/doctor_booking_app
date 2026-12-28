// Builds an .ics calendar file for one booking. Works with Apple, Google
// and Outlook calendars. India has no daylight saving, so IST is always UTC+5:30.

import { SLOT_LENGTH_MINUTES } from "./slots";

const IST_OFFSET_MINUTES = 5 * 60 + 30;

function utcStamp(ms: number): string {
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export function bookingIcs(opts: {
  id: string;
  date: string; // "YYYY-MM-DD", clinic time
  time: string; // "HH:MM" or "HH:MM:SS", clinic time
  clinicName: string;
  now: Date;
}): string {
  const [y, m, d] = opts.date.split("-").map(Number);
  const [hh, mm] = opts.time.split(":").map(Number);
  const startUtc = Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MINUTES * 60_000;
  const endUtc = startUtc + SLOT_LENGTH_MINUTES * 60_000;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Clinic Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${opts.id}@clinic-booking`,
    `DTSTAMP:${utcStamp(opts.now.getTime())}`,
    `DTSTART:${utcStamp(startUtc)}`,
    `DTEND:${utcStamp(endUtc)}`,
    `SUMMARY:${escapeText(`Appointment at ${opts.clinicName}`)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Appointment reminder",
    "TRIGGER:-PT1H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
