import { describe, expect, it } from "vitest";
import {
  allSlots,
  bookingRef,
  checkDate,
  dayParts,
  formatClockInClinic,
  groupSlots,
  formatTime,
  freeSlots,
  isSlotInPast,
  isValidPhone,
  isValidSlotTime,
  nextOpenDay,
  nextOpenDays,
  previousOpenDay,
  normalizePhone,
  todayInClinic,
} from "./slots";

// Sat 26 Dec 2026, 10:20 in India (IST = UTC+5:30) -> 04:50 UTC.
const SAT_1020_IST = new Date("2026-12-26T04:50:00Z");

describe("allSlots", () => {
  it("has 32 slots from 09:00 to 16:45", () => {
    const slots = allSlots();
    expect(slots).toHaveLength(32);
    expect(slots[0]).toBe("09:00");
    expect(slots[1]).toBe("09:15");
    expect(slots.at(-1)).toBe("16:45");
  });
});

describe("todayInClinic", () => {
  it("uses India time, not UTC", () => {
    // 20:00 UTC on 25 Dec is already 01:30 on 26 Dec in India.
    expect(todayInClinic(new Date("2026-12-25T20:00:00Z"))).toBe("2026-12-26");
  });
});

describe("checkDate", () => {
  it("accepts today and a normal weekday", () => {
    expect(checkDate("2026-12-26", SAT_1020_IST)).toEqual({ ok: true });
    expect(checkDate("2026-12-28", SAT_1020_IST)).toEqual({ ok: true });
  });
  it("rejects Sunday", () => {
    expect(checkDate("2026-12-27", SAT_1020_IST)).toEqual({ ok: false, reason: "sunday" });
  });
  it("rejects the past", () => {
    expect(checkDate("2026-12-25", SAT_1020_IST)).toEqual({ ok: false, reason: "past" });
  });
  it("allows day 30 and rejects day 31", () => {
    expect(checkDate("2027-01-25", SAT_1020_IST)).toEqual({ ok: true }); // Mon, +30
    expect(checkDate("2027-01-26", SAT_1020_IST)).toEqual({ ok: false, reason: "too-far" });
  });
  it("rejects nonsense", () => {
    expect(checkDate("2026-02-30", SAT_1020_IST)).toEqual({ ok: false, reason: "invalid" });
    expect(checkDate("tomorrow", SAT_1020_IST)).toEqual({ ok: false, reason: "invalid" });
  });
});

describe("isValidSlotTime", () => {
  it("accepts grid times in opening hours only", () => {
    expect(isValidSlotTime("09:00")).toBe(true);
    expect(isValidSlotTime("16:45")).toBe(true);
    expect(isValidSlotTime("17:00")).toBe(false);
    expect(isValidSlotTime("08:45")).toBe(false);
    expect(isValidSlotTime("09:10")).toBe(false);
    expect(isValidSlotTime("9:00")).toBe(false);
  });
});

describe("freeSlots", () => {
  it("hides booked slots and slots that already started today", () => {
    const free = freeSlots("2026-12-26", ["10:30:00", "11:00:00"], SAT_1020_IST);
    expect(free[0]).toBe("10:45"); // 10:15 started, 10:30 booked
    expect(free).not.toContain("11:00");
    expect(free).not.toContain("10:15");
  });
  it("shows every unbooked slot on a future day", () => {
    expect(freeSlots("2026-12-28", ["09:00:00"], SAT_1020_IST)).toHaveLength(31);
  });
  it("treats a slot starting right now as past", () => {
    const at1015 = new Date("2026-12-26T04:45:00Z");
    expect(isSlotInPast("2026-12-26", "10:15", at1015)).toBe(true);
    expect(isSlotInPast("2026-12-26", "10:30", at1015)).toBe(false);
  });
});

describe("nextOpenDays", () => {
  it("skips Sunday", () => {
    expect(nextOpenDays(SAT_1020_IST, 3)).toEqual(["2026-12-26", "2026-12-28", "2026-12-29"]);
  });
});

describe("phone", () => {
  it("normalizes and validates", () => {
    expect(normalizePhone("+91 98765-43210")).toBe("+919876543210");
    expect(isValidPhone("+919876543210")).toBe(true);
    expect(isValidPhone("9876543210")).toBe(true);
    expect(isValidPhone("12345")).toBe(false);
    expect(isValidPhone("98765abcde")).toBe(false);
  });
});

describe("previousOpenDay / nextOpenDay", () => {
  it("skips Sunday in both directions", () => {
    expect(nextOpenDay("2026-12-26")).toBe("2026-12-28"); // Sat -> Mon
    expect(previousOpenDay("2026-12-28")).toBe("2026-12-26"); // Mon -> Sat
  });
  it("moves one day on normal days, across months", () => {
    expect(nextOpenDay("2026-12-31")).toBe("2027-01-01");
    expect(previousOpenDay("2027-01-01")).toBe("2026-12-31");
  });
});

describe("groupSlots", () => {
  it("splits at noon", () => {
    const g = groupSlots(allSlots());
    expect(g.morning).toHaveLength(12); // 09:00 ... 11:45
    expect(g.afternoon).toHaveLength(20); // 12:00 ... 16:45
    expect(g.afternoon[0]).toBe("12:00");
  });
});

describe("dayParts / bookingRef / formatClockInClinic", () => {
  it("formats a day card", () => {
    expect(dayParts("2026-12-29")).toEqual({ weekday: "Tue", day: "29", month: "Dec" });
  });
  it("makes a short reference", () => {
    expect(bookingRef("be3bdbb5-40df-4528-9f31-2d1377d69747")).toBe("#BE3B");
  });
  it("shows clinic clock time", () => {
    expect(formatClockInClinic(SAT_1020_IST)).toBe("10:20 am");
  });
});

describe("formatTime", () => {
  it("formats 12-hour time", () => {
    expect(formatTime("09:00")).toBe("9:00 am");
    expect(formatTime("12:15:00")).toBe("12:15 pm");
    expect(formatTime("16:45")).toBe("4:45 pm");
  });
});
