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

// Mirrors SQL triggers credit_checkin_coins / credit_diary_coins: every team member gets these once per week / per diary date.
export const ACTIVITY_COINS = { checkin: 10, diario: 15 } as const;

/** FlowCoins a team's activity log yields per member: one credit per distinct (kind, date), however many records share it. */
export function activityCoins(records: readonly { kind: keyof typeof ACTIVITY_COINS; date: string }[]) {
  return [...new Set(records.map((r) => `${r.kind}|${r.date}`))].reduce((sum, key) => sum + ACTIVITY_COINS[key.split("|")[0] as keyof typeof ACTIVITY_COINS], 0);
}

export const REWARD_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const REWARD_IMAGE_MAX_MB = 15;

/** Why a product photo cannot be used, or null when it can. Photos are shrunk in the browser before upload. */
export function rewardImageProblem(file: { type: string; size: number }) {
  if (!(REWARD_IMAGE_TYPES as readonly string[]).includes(file.type)) return "Envie a foto em JPG, PNG ou WEBP.";
  if (file.size <= 0) return "O arquivo da foto está vazio.";
  if (file.size > REWARD_IMAGE_MAX_MB * 1024 * 1024) return `A foto pode ter no máximo ${REWARD_IMAGE_MAX_MB} MB.`;
  return null;
}

/** Size a photo is shrunk to so its longest side fits `max`, never enlarging it. */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
