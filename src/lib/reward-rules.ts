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

export const rewardPoints = (points: number) => points.toLocaleString("pt-BR", { maximumFractionDigits: 2 });