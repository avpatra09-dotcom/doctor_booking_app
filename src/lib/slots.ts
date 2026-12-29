// Pure slot/date helpers. No database, no React: easy to unit test.
// Dates are "YYYY-MM-DD" strings and times are "HH:MM" strings, in clinic time.

export const CLINIC_TIME_ZONE = "Asia/Kolkata";
export const FIRST_SLOT_MINUTES = 9 * 60; // 09:00
export const LAST_SLOT_MINUTES = 16 * 60 + 45; // 16:45 (ends 17:00)
export const SLOT_LENGTH_MINUTES = 15;
export const BOOK_AHEAD_DAYS = 30;

export type DateCheck =
  | { ok: true }
  | { ok: false; reason: "invalid" | "past" | "too-far" | "sunday" };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function clinicParts(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** Today's date in clinic time, e.g. "2026-12-26". */
export function todayInClinic(now: Date): string {
  return clinicParts(now).date;
}

/** Minutes since midnight, in clinic time. */
export function minutesNowInClinic(now: Date): number {
  return clinicParts(now).minutes;
}

function toUtcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function isValidDate(date: string): boolean {
  if (!DATE_RE.test(date)) return false;
  const d = toUtcDate(date);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

export function addDays(date: string, days: number): string {
  const d = toUtcDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function isSunday(date: string): boolean {
  return toUtcDate(date).getUTCDay() === 0;
}

/** Last date a patient may book: today + 30 days. */
export function lastBookableDate(now: Date): string {
  return addDays(todayInClinic(now), BOOK_AHEAD_DAYS);
}

/** Can a patient book on this date at all? (ignores which slots are taken) */
export function checkDate(date: string, now: Date): DateCheck {
  if (!isValidDate(date)) return { ok: false, reason: "invalid" };
  const today = todayInClinic(now);
  if (date < today) return { ok: false, reason: "past" };
  if (date > lastBookableDate(now)) return { ok: false, reason: "too-far" };
  if (isSunday(date)) return { ok: false, reason: "sunday" };
  return { ok: true };
}

function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function fromMinutes(total: number): string {
  const h = String(Math.floor(total / 60)).padStart(2, "0");
  const m = String(total % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/** All 32 slot start times: "09:00" ... "16:45". */
export function allSlots(): string[] {
  const slots: string[] = [];
  for (let t = FIRST_SLOT_MINUTES; t <= LAST_SLOT_MINUTES; t += SLOT_LENGTH_MINUTES) {
    slots.push(fromMinutes(t));
  }
  return slots;
}

/** Is this a real slot start time on the 15-minute grid within opening hours? */
export function isValidSlotTime(time: string): boolean {
  if (!TIME_RE.test(time)) return false;
  const t = toMinutes(time);
  return (
    t >= FIRST_SLOT_MINUTES &&
    t <= LAST_SLOT_MINUTES &&
    (t - FIRST_SLOT_MINUTES) % SLOT_LENGTH_MINUTES === 0
  );
}

/** Has this slot already started (only possible for today)? */
export function isSlotInPast(date: string, time: string, now: Date): boolean {
  const today = todayInClinic(now);
  if (date < today) return true;
  if (date > today) return false;
  return toMinutes(time) <= minutesNowInClinic(now);
}

/**
 * Free slots for a date: every slot that isn't booked and hasn't started yet.
 * `booked` may come straight from Postgres ("09:15:00"); seconds are ignored.
 */
export function freeSlots(date: string, booked: string[], now: Date): string[] {
  const taken = new Set(booked.map((t) => t.slice(0, 5)));
  return allSlots().filter((t) => !taken.has(t) && !isSlotInPast(date, t, now));
}

/** The next `count` open days (Mon–Sat), starting today, within the booking window. */
export function nextOpenDays(now: Date, count: number): string[] {
  const days: string[] = [];
  const last = lastBookableDate(now);
  for (let d = todayInClinic(now); d <= last && days.length < count; d = addDays(d, 1)) {
    if (!isSunday(d)) days.push(d);
  }
  return days;
}

/** "Sat 2 Jan" */
export function formatDateShort(date: string): string {
  return toUtcDate(date).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** "Saturday, 2 January 2027" */
export function formatDateLong(date: string): string {
  return toUtcDate(date).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "10:15 am" */
export function formatTime(time: string): string {
  const t = toMinutes(time.slice(0, 5));
  const h = Math.floor(t / 60);
  const m = String(t % 60).padStart(2, "0");
  const suffix = h < 12 ? "am" : "pm";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${suffix}`;
}

/** The open day (Mon–Sat) before this date. */
export function previousOpenDay(date: string): string {
  let d = addDays(date, -1);
  while (isSunday(d)) d = addDays(d, -1);
  return d;
}

/** The open day (Mon–Sat) after this date. */
export function nextOpenDay(date: string): string {
  let d = addDays(date, 1);
  while (isSunday(d)) d = addDays(d, 1);
  return d;
}

/** Split slot times into morning (before 12:00) and afternoon. */
export function groupSlots(times: string[]): { morning: string[]; afternoon: string[] } {
  return {
    morning: times.filter((t) => toMinutes(t.slice(0, 5)) < 12 * 60),
    afternoon: times.filter((t) => toMinutes(t.slice(0, 5)) >= 12 * 60),
  };
}

/** Parts for a day card: { weekday: "Tue", day: "29", month: "Dec" } */
export function dayParts(date: string): { weekday: string; day: string; month: string } {
  const d = toUtcDate(date);
  const fmt = (o: Intl.DateTimeFormatOptions) =>
    d.toLocaleDateString("en-IN", { ...o, timeZone: "UTC" });
  return { weekday: fmt({ weekday: "short" }), day: String(d.getUTCDate()), month: fmt({ month: "short" }) };
}

/** Current clinic clock time as "10:42 am". */
export function formatClockInClinic(now: Date): string {
  return formatTime(fromMinutes(minutesNowInClinic(now)));
}

/** Short booking reference shown to patients, e.g. "#7F3A". */
export function bookingRef(id: string): string {
  return `#${id.replace(/-/g, "").slice(0, 4).toUpperCase()}`;
}

/** Strip spaces, dashes, dots and brackets so "+91 98765-43210" -> "+919876543210". */
export function normalizePhone(raw: string): string {
  return raw.replace(/[\s\-().]/g, "");
}

/** Same rule as the database check: optional +, then 10–15 digits. */
export function isValidPhone(phone: string): boolean {
  return /^\+?[0-9]{10,15}$/.test(phone);
}
