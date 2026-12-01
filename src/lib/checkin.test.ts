import { describe, expect, it } from "vitest";
import { checkinPending, checkinWeekStart } from "./checkin";

describe("weekly check-in reminder", () => {
  it("the week starts on Monday in the school's time zone", () => {
    expect(checkinWeekStart(new Date("2026-12-01T15:00:00Z"))).toBe("2026-11-30"); // Tuesday
    expect(checkinWeekStart(new Date("2026-12-06T20:00:00Z"))).toBe("2026-11-30"); // Sunday
    expect(checkinWeekStart(new Date("2026-12-07T12:00:00Z"))).toBe("2026-12-07"); // Monday
  });
  it("Monday 02:00 UTC is still Sunday night in Mato Grosso", () => {
    expect(checkinWeekStart(new Date("2026-12-07T02:00:00Z"))).toBe("2026-11-30");
  });
  it("reminds only while this week's check-in is missing", () => {
    const now = new Date("2026-12-01T15:00:00Z");
    expect(checkinPending([], now)).toBe(true);
    expect(checkinPending([{ week_start: "2026-11-23" }], now)).toBe(true);
    expect(checkinPending([{ week_start: "2026-11-23" }, { week_start: "2026-11-30" }], now)).toBe(false);
  });
});
