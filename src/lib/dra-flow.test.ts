import { describe, expect, it } from "vitest";
import { DRA_FLOW_DAILY_LIMIT, coinsMissing, daysUntil, withinDailyLimit } from "./dra-flow";

describe("Dra. Flow rules", () => {
  it("tells how many FlowCoins are still missing for an item", () => {
    expect(coinsMissing(3.5, 10)).toBe(6.5);
    expect(coinsMissing(10, 10)).toBe(0);
    expect(coinsMissing(25, 10)).toBe(0);
  });

  it("stops a group at the daily question limit", () => {
    expect(withinDailyLimit(DRA_FLOW_DAILY_LIMIT - 1)).toBe(true);
    expect(withinDailyLimit(DRA_FLOW_DAILY_LIMIT)).toBe(false);
  });

  it("counts days to a deadline on the Cuiabá calendar", () => {
    const now = new Date("2026-12-01T16:00:00Z"); // 12:00 in Cuiabá
    expect(daysUntil("2026-12-02T03:59:00Z", now)).toBe(0); // 23:59 same day in Cuiabá
    expect(daysUntil("2026-12-04T16:00:00Z", now)).toBe(3);
    expect(daysUntil("2026-11-29T16:00:00Z", now)).toBe(-2);
  });
});
