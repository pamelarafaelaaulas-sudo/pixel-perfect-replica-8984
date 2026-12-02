// Mirrors SQL submit_group_checkin: date_trunc('week', now() AT TIME ZONE 'America/Campo_Grande')::date (Monday).
const ZONE = "America/Campo_Grande";

/** Monday (YYYY-MM-DD) of the school week that contains `now`, in the school's time zone. */
export function checkinWeekStart(now: Date = new Date()): string {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const local = new Date(`${day}T00:00:00Z`);
  const sinceMonday = (local.getUTCDay() + 6) % 7;
  local.setUTCDate(local.getUTCDate() - sinceMonday);
  return local.toISOString().slice(0, 10);
}

/** True while the team has no check-in for the current week. */
export function checkinPending(checkins: readonly { week_start: string }[], now: Date = new Date()): boolean {
  const week = checkinWeekStart(now);
  return !checkins.some((c) => c.week_start === week);
}

// ---- Quality guard (mirrors SQL checkin_meaningful_words / submit_group_checkin; change both together) ----

/** Minimum number of distinct meaningful words in each mandatory answer. */
export const CHECKIN_MIN_WORDS = { progress: 4, nextStep: 3 } as const;

// Same accent map as the SQL translate() call.
const ACCENTS_FROM = "áàâãäéèêëíìîïóòôõöúùûüç";
const ACCENTS_TO = "aaaaaeeeeiiiiooooouuuuc";

/** Words that say nothing about the work; they never count towards the minimum. */
export const CHECKIN_EVASIVE_WORDS: readonly string[] = [
  "nao", "sim", "nada", "nenhum", "nenhuma", "nenhuns", "okay", "sla", "sei", "tudo", "certo", "bem", "sem",
  "novidade", "novidades", "blz", "beleza", "normal", "tranquilo", "legal", "bom", "boa", "otimo", "teste",
  "testando", "coisa", "coisas", "algo", "ainda", "igual", "mesmo", "mesma",
];

/** Distinct words with 3+ characters, a vowel, no letter repeated 3 times in a row, and not evasive. */
export function checkinMeaningfulWords(text: string): number {
  const plain = [...text.toLowerCase()].map((ch) => { const i = ACCENTS_FROM.indexOf(ch); return i >= 0 ? ACCENTS_TO.charAt(i) : ch; }).join("");
  const words = plain.replace(/[^a-z0-9]+/g, " ").split(" ");
  const kept = new Set(words.filter((w) => w.length >= 3 && /[aeiou]/.test(w) && !/(.)\1\1/.test(w) && !CHECKIN_EVASIVE_WORDS.includes(w)));
  return kept.size;
}

export const CHECKIN_PROGRESS_PROBLEM = `Conte o que a equipe fez nesta semana com pelo menos ${CHECKIN_MIN_WORDS.progress} palavras. Respostas como "não", "nada" ou "ok" não valem.`;
export const CHECKIN_NEXT_STEP_PROBLEM = `Escreva o próximo passo da equipe com pelo menos ${CHECKIN_MIN_WORDS.nextStep} palavras.`;

/** Why a weekly check-in cannot be registered, per field; empty object when it can. "Dificuldades" stays free. */
export function checkinProblems(progress: string, nextStep: string): { progress?: string; nextStep?: string } {
  return {
    ...(checkinMeaningfulWords(progress) < CHECKIN_MIN_WORDS.progress ? { progress: CHECKIN_PROGRESS_PROBLEM } : {}),
    ...(checkinMeaningfulWords(nextStep) < CHECKIN_MIN_WORDS.nextStep ? { nextStep: CHECKIN_NEXT_STEP_PROBLEM } : {}),
  };
}
