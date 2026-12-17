import { describe, it, expect } from "vitest";
import { calendarRange, overlapDays, validDay, addDays } from "@/lib/calendar";

describe("calendar ranges", () => {
  it("month handles lengths and leap years", () => {
    expect(calendarRange("month", "2027-02-15")).toMatchObject({ start: "2027-02-01", days: 28, prev: "2027-01-01", next: "2027-03-01" });
    expect(calendarRange("month", "2028-02-10").days).toBe(29); expect(calendarRange("month", "2027-12-31")).toMatchObject({ days: 31, next: "2028-01-01" });
  });
  it("week starts on Monday, including from a Sunday", () => {
    expect(calendarRange("week", "2026-12-13").start).toBe("2026-12-07"); // Sunday -> Monday before
    expect(calendarRange("week", "2026-12-14")).toMatchObject({ start: "2026-12-14", days: 7, next: "2026-12-21", prev: "2026-12-07" });
  });
  it("day and agenda", () => { expect(calendarRange("day", "2027-03-01")).toMatchObject({ days: 1, next: "2027-03-02", prev: "2027-02-28" }); expect(calendarRange("agenda", "2027-03-01").days).toBe(60); });
  it("validates day strings strictly", () => { expect(validDay("2027-02-30")).toBe(false); expect(validDay("2027-2-3")).toBe(false); expect(validDay("2027-02-28")).toBe(true); expect(validDay(undefined)).toBe(false); expect(addDays("2027-12-31", 1)).toBe("2028-01-01"); });
  it("counts overlap days in IST, end-exclusive", () => {
    const s = new Date("2027-03-10T00:00:00+05:30"), e = new Date("2027-03-13T00:00:00+05:30"); // 3 days: 10,11,12
    expect(overlapDays(s, e, "2027-03-01", 31)).toBe(3); expect(overlapDays(s, e, "2027-03-11", 1)).toBe(1); expect(overlapDays(s, e, "2027-03-13", 5)).toBe(0); expect(overlapDays(s, e, "2027-03-12", 5)).toBe(1);
  });
});
