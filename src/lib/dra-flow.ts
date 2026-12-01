/** Dra. Flow: pure rules of the group's shared science mentor chat (tested). */
export const DRA_FLOW_MODES = ["livre", "ideias", "escrita", "banca", "suporte"] as const;
export type DraFlowMode = (typeof DRA_FLOW_MODES)[number];

/** One-tap starters; each sends its text with its mode. */
export const DRA_FLOW_SHORTCUTS: { mode: Exclude<DraFlowMode, "livre">; label: string; message: string }[] = [
  { mode: "ideias", label: "Me ajude a pensar", message: "Estamos travados nesta etapa. Pode nos ajudar a pensar, sem dar a resposta pronta?" },
  { mode: "escrita", label: "Conectar com meus artigos", message: "Como podemos usar os artigos que cadastramos no nosso texto, citando do jeito certo na ABNT?" },
  { mode: "banca", label: "Simular banca da feira", message: "Quero treinar para a banca. Faça 3 perguntas difíceis de avaliador sobre o nosso projeto." },
  { mode: "suporte", label: "Prazos e FlowCoins", message: "Quanto tempo falta para o prazo desta etapa e quantos FlowCoins faltam para eu resgatar algo na Lojinha?" },
];

export const DRA_FLOW_MAX_QUESTION = 2000;
/** Questions one group may ask in 24 hours; protects the teacher's own AI quota. */
export const DRA_FLOW_DAILY_LIMIT = 60;
/** Earlier messages sent back to the model so the conversation (and a mock panel) keeps its thread. */
export const DRA_FLOW_HISTORY = 16;

export const withinDailyLimit = (askedInLastDay: number) => askedInLastDay < DRA_FLOW_DAILY_LIMIT;

/** FlowCoins still needed for an item; 0 when the balance already covers it. */
export function coinsMissing(balance: number, cost: number) {
  return Math.max(0, Math.round((cost - balance) * 100) / 100);
}

/** Whole days until a deadline (negative when late), counted on the Cuiabá calendar. */
export function daysUntil(due: string | Date, now: Date = new Date()) {
  const day = (d: Date) => {
    const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
    return Date.parse(`${p}T00:00:00Z`);
  };
  return Math.round((day(new Date(due)) - day(now)) / 86_400_000);
}

export const clip = (text: string | null | undefined, max: number) => {
  const t = (text ?? "").trim();
  return t.length > max ? `${t.slice(0, max)}…` : t;
};
