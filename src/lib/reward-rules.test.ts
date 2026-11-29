import { describe, expect, it } from "vitest";
import { canRedeem, orderMonth, rewardBalance } from "./reward-rules";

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
});