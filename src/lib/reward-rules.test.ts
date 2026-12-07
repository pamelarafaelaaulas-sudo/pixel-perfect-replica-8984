import { describe, expect, it } from "vitest";
import { activityCoins, canRedeem, fitWithin, orderMonth, physicalRewardLimitReached, rewardBalance, rewardImageProblem } from "./reward-rules";

describe("individual reward wallets", () => {
  it("each student spends only their own balance", () => {
    expect(rewardBalance(6, 2)).toBe(4);
    expect(rewardBalance(6, 0)).toBe(6);
  });
  it("redeeming an item deducts its point cost without changing earned points", () => {
    const earned = 3;
    expect(rewardBalance(earned, 0.5)).toBe(2.5);
    expect(earned).toBe(3);
  });
  it("cannot redeem above the available balance", () => {
    expect(canRedeem(2, 3)).toBe(false);
    expect(canRedeem(3, 3)).toBe(true);
    expect(canRedeem(3, 0)).toBe(false);
  });
  it("monthly order filtering follows Cuiaba's date", () => {
    expect(orderMonth("2026-12-01T02:00:00Z")).toBe("2026-11");
    expect(orderMonth("2026-12-01T05:00:00Z")).toBe("2026-12");
  });
  it("limits each student to one physical redemption per month", () => {
    const date = "2026-12-10T12:00:00Z";
    expect(physicalRewardLimitReached([], date)).toBe(false);
    expect(physicalRewardLimitReached([{ item_category: "objeto", created_at: "2026-12-01T05:00:00Z" }], date)).toBe(true);
  });
  it("does not count services toward the physical limit", () => {
    expect(physicalRewardLimitReached([{ item_category: "serviço", created_at: "2026-12-01T05:00:00Z" }], "2026-12-10T12:00:00Z")).toBe(false);
  });
  it("renews the allowance at the next month in Cuiaba", () => {
    const orders = [{ item_category: "objeto", created_at: "2026-11-20T12:00:00Z" }];
    expect(physicalRewardLimitReached(orders, "2026-12-01T03:59:59Z")).toBe(true);
    expect(physicalRewardLimitReached(orders, "2026-12-01T04:00:00Z")).toBe(false);
  });
  it("an on-time weekly check-in gives 10 FlowCoins", () => {
    expect(activityCoins([{ kind: "checkin", date: "2026-11-30" }])).toBe(10);
  });
  it("a complete diary record gives 15 FlowCoins", () => {
    expect(activityCoins([{ kind: "diario", date: "2026-12-01" }])).toBe(15);
  });
  it("repeated records for the same week or day are credited once", () => {
    expect(activityCoins([
      { kind: "diario", date: "2026-12-01" }, { kind: "diario", date: "2026-12-01" },
      { kind: "diario", date: "2026-12-02" }, { kind: "checkin", date: "2026-11-30" },
    ])).toBe(40);
  });
  it("accepts a real product photo in JPG, PNG or WEBP", () => {
    expect(rewardImageProblem({ type: "image/jpeg", size: 3_000_000 })).toBeNull();
    expect(rewardImageProblem({ type: "image/png", size: 1 })).toBeNull();
    expect(rewardImageProblem({ type: "image/webp", size: 15 * 1024 * 1024 })).toBeNull();
  });
  it("refuses files that are not photos, empty or too heavy", () => {
    expect(rewardImageProblem({ type: "application/pdf", size: 1000 })).toMatch(/JPG/);
    expect(rewardImageProblem({ type: "image/jpeg", size: 0 })).toMatch(/vazio/);
    expect(rewardImageProblem({ type: "image/jpeg", size: 15 * 1024 * 1024 + 1 })).toMatch(/15 MB/);
  });
  it("shrinks large photos keeping proportion and never enlarges small ones", () => {
    expect(fitWithin(4000, 3000, 1200)).toEqual({ width: 1200, height: 900 });
    expect(fitWithin(600, 800, 1200)).toEqual({ width: 600, height: 800 });
  });
});
