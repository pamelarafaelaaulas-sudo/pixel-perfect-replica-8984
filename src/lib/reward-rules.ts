export function rewardBalance(earned: number, spent: number) {
  return Math.round((earned - spent) * 100) / 100;
}

export function canRedeem(balance: number, cost: number) {
  return Number.isFinite(balance) && Number.isFinite(cost) && cost > 0 && balance >= cost;
}

export function orderMonth(date: string | Date) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba", year: "numeric", month: "2-digit" }).formatToParts(new Date(date));
  return `${parts.find((p) => p.type === "year")?.value}-${parts.find((p) => p.type === "month")?.value}`;
}

export function physicalRewardLimitReached(orders: readonly { item_category: string; created_at: string }[], date: string | Date) {
  const month = orderMonth(date);
  return orders.some((order) => order.item_category === "objeto" && orderMonth(order.created_at) === month);
}

export const rewardPoints = (points: number) => points.toLocaleString("pt-BR", { maximumFractionDigits: 2 });