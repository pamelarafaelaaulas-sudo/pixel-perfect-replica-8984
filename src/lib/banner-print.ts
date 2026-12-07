import { normalizePhone } from "./reminders";
import type { BannerFeedback } from "./banner-review";
import { fmtDateTime } from "./format";

/** Characters no print shop computer accepts in a file name (Windows is the strictest). */
const FORBIDDEN = /[\\/:*?"<>|\u0000-\u001f]/g;
const MAX_NAME = 120;

const cleanPart = (s: string | null | undefined) =>
  (s ?? "")
    .normalize("NFC")
    .replace(FORBIDDEN, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+|\.+$/g, "")
    .trim();

/** Extension of the file the group sent; the banner is a PDF unless it clearly is an image. */
export function printExtension(original: string | null | undefined): string {
  const m = /\.([a-z0-9]{2,4})$/i.exec((original ?? "").trim());
  const ext = m?.[1]?.toLowerCase();
  if (ext === "png") return "png";
  if (ext === "jpg" || ext === "jpeg") return "jpg";
  return "pdf";
}

/**
 * Name the print shop receives: "GROUP NAME_PROJECT CODE.pdf".
 * Without a code yet the group name stands alone; without a name the code does.
 */
export function printFileName(
  groupName: string | null | undefined,
  code: string | null | undefined,
  original?: string | null,
): string {
  const name = cleanPart(groupName).slice(0, MAX_NAME).trim();
  const cod = cleanPart(code);
  const base = [name, cod].filter(Boolean).join("_") || "Banner";
  return `${base}.${printExtension(original)}`;
}

/** Two files never share a name inside one package: the second becomes "name (2).pdf". */
export function uniqueFileNames(names: string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((n) => {
    const key = n.toLowerCase();
    const count = (seen.get(key) ?? 0) + 1;
    seen.set(key, count);
    if (count === 1) return n;
    const dot = n.lastIndexOf(".");
    return dot > 0 ? `${n.slice(0, dot)} (${count})${n.slice(dot)}` : `${n} (${count})`;
  });
}

/** The teacher's most repeated banner corrections, one click each. */
export const QUICK_NOTES = [
  {
    key: "fonte",
    label: "Fonte pequena",
    text: "Aumentem o tamanho da fonte: o corpo do texto precisa de no mínimo 24 pt e os títulos de 40 pt ou mais, para ser lido a 1 metro de distância.",
  },
  {
    key: "grafico",
    label: "Gráfico sem eixos ou legenda",
    text: "Identifiquem os gráficos e as tabelas: coloquem título, nome dos eixos com a unidade de medida, legenda e a fonte dos dados.",
  },
  {
    key: "contraste",
    label: "Contraste fraco",
    text: "Melhorem o contraste entre o texto e o fundo: usem texto escuro sobre fundo claro (ou o contrário) e evitem texto em cima de imagem.",
  },
  {
    key: "texto",
    label: "Muito texto",
    text: "Reduzam os blocos de texto corrido: resumam em frases curtas ou tópicos e deixem espaço em branco entre as seções.",
  },
  {
    key: "imagem",
    label: "Imagem borrada",
    text: "Troquem as imagens em baixa resolução por versões nítidas: no tamanho de impressão (90 cm × 120 cm) elas saem borradas.",
  },
  {
    key: "referencias",
    label: "Referências fora da ABNT",
    text: "Revisem as referências: são no mínimo 3, no padrão ABNT (NBR 6023), em ordem alfabética, e toda obra citada no texto precisa aparecer na lista.",
  },
  {
    key: "pessoa",
    label: "Texto em 1ª pessoa",
    text: "Reescrevam os trechos em 1ª pessoa (“nós fizemos”, “observamos”) em linguagem impessoal (“foi realizado”, “observou-se”).",
  },
  {
    key: "modelo",
    label: "Modelo alterado",
    text: "Restaurem o cabeçalho do modelo oficial: logo da escola, nome da feira, título e código do projeto não podem ser movidos, alterados nem removidos.",
  },
  {
    key: "secoes",
    label: "Falta seção",
    text: "Incluam todas as seções obrigatórias: Introdução, Objetivos, Metodologia, Resultados e Discussão, Conclusão e Referências.",
  },
  {
    key: "coerencia",
    label: "Diverge do projeto",
    text: "Alinhem o banner com o projeto escrito entregue no FECITI Flow: objetivos, metodologia e dados precisam ser os mesmos nos dois.",
  },
] as const;

export type QuickKey = (typeof QUICK_NOTES)[number]["key"];
export const QUICK_KEYS: readonly QuickKey[] = QUICK_NOTES.map((q) => q.key);
export const isQuickKey = (v: unknown): v is QuickKey => QUICK_KEYS.some((k) => k === v);

const sameNote = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/** Adds one correction as a new "- " line; a correction already in the text is not repeated. */
export function appendNote(notes: string, addition: string): string {
  const add = addition.replace(/\s+/g, " ").trim();
  if (!add) return notes;
  if (sameNote(notes).includes(sameNote(add))) return notes;
  const base = notes.replace(/\s+$/, "");
  return base ? `${base}\n- ${add}` : `- ${add}`;
}

/** What the teacher can take from the AI diagnosis into her own feedback, in order of gravity. Never a score. */
export function diagnosisNotes(f: BannerFeedback): string[] {
  const out: string[] = [];
  if (f.sectionsMissing.length > 0) out.push(`Incluam a(s) seção(ões) que falta(m): ${f.sectionsMissing.join(", ")}.`);
  if (!f.templateOk) out.push(QUICK_NOTES.find((q) => q.key === "modelo")!.text);
  if (!f.thirdPersonOk) out.push(QUICK_NOTES.find((q) => q.key === "pessoa")!.text);
  if (f.orphanCitations.length > 0)
    out.push(`Coloquem nas Referências as obras citadas no texto que não aparecem na lista: ${f.orphanCitations.join("; ")}.`);
  for (const d of f.coherence.divergences) out.push(`Alinhem com o projeto escrito: ${d}`);
  for (const a of f.annotations) {
    if (a.severity === "destaque") continue;
    out.push(a.section ? `${a.section}: ${a.note}` : a.note);
  }
  return [...new Set(out.map((s) => s.trim()).filter(Boolean))];
}

/** One annotation as a line of the teacher's feedback. */
export function annotationNote(a: { section: string; note: string }): string {
  return a.section ? `${a.section}: ${a.note}` : a.note;
}

export type NoticeMember = { name: string | null | undefined; whatsapp: string | null | undefined };

/** Members the teacher can warn with one click (valid WhatsApp only), with the text ready. */
export function reviewNotices(
  members: NoticeMember[],
  info: { code: string | null; version: number; due: string; teacherName: string },
): { name: string; phone: string; text: string }[] {
  const project = info.code ? `do projeto ${info.code}` : "do seu projeto";
  return members.flatMap((m) => {
    const phone = normalizePhone(m.whatsapp);
    if (!phone) return [];
    const first = (m.name ?? "").trim().split(/\s+/)[0] || "equipe";
    return [
      {
        name: (m.name ?? "").trim() || "Aluno(a)",
        phone,
        text: `Olá, ${first}! A professora ${info.teacherName} publicou a devolutiva do banner ${project} no FECITI Flow. O grupo tem até ${info.due} para enviar a versão ${info.version}. Entre no aplicativo, leia os ajustes e reenvie o banner dentro do prazo.`,
      },
    ];
  });
}

export type PrintStatus = "sem_arquivo" | "ajustes" | "reavaliar" | "liberado" | "analise";

export const PRINT_STATUS_LABEL: Record<PrintStatus, string> = {
  sem_arquivo: "Sem arquivo",
  ajustes: "Requer ajustes",
  reavaliar: "Ajustes entregues",
  liberado: "Liberado para a gráfica",
  analise: "Aguardando correção",
};

/**
 * Where a banner stands on its way to the print shop.
 * Released wins; an open feedback round means "needs changes"; an answered round not yet released waits for the teacher.
 */
export function printStatus(b: {
  hasFile: boolean;
  approved: boolean;
  reviews: { resubmitted_at: string | null }[];
}): PrintStatus {
  if (!b.hasFile) return "sem_arquivo";
  if (b.approved) return "liberado";
  if (b.reviews.some((r) => !r.resubmitted_at)) return "ajustes";
  if (b.reviews.length > 0) return "reavaliar";
  return "analise";
}

/**
 * The banner's situation and the deadline of the version the group still owes, read from the feedback rounds
 * themselves: sending, editing or cancelling a round changes it everywhere with nothing else to update.
 */
export function bannerSituation(
  b: { hasFile: boolean; approved: boolean; reviews: { resubmit_due_at: string; resubmitted_at: string | null }[] },
  now: Date = new Date(),
): { status: PrintStatus; label: string; version: number; dueAt: string | null; overdue: boolean; detail: string | null } {
  const status = printStatus(b);
  // Each answered or open round stands for one more version: with 1 round the group owes (or sent) V2.
  const version = b.reviews.length + 1;
  const open = status === "ajustes" ? (b.reviews.find((r) => !r.resubmitted_at) ?? null) : null;
  const overdue = !!open && new Date(open.resubmit_due_at).getTime() < now.getTime();
  const detail = open
    ? overdue
      ? `V${version} atrasada · o prazo era ${fmtDateTime(open.resubmit_due_at)}`
      : `V${version} até ${fmtDateTime(open.resubmit_due_at)}`
    : status === "reavaliar"
      ? `V${version} entregue`
      : null;
  return { status, label: PRINT_STATUS_LABEL[status], version, dueAt: open?.resubmit_due_at ?? null, overdue, detail };
}

/* ---------------- Correction queue ---------------- */

/** Queue order: what waits on the teacher first, then what waits on the group, then what is done. */
export const QUEUE_ORDER: PrintStatus[] = ["analise", "reavaliar", "ajustes", "liberado", "sem_arquivo"];

/** The banner is waiting on the teacher: a first file to correct or a new version to look at again. */
export const needsCorrection = (s: PrintStatus) => s === "analise" || s === "reavaliar";

/** Sorts by `QUEUE_ORDER`; inside one situation, whoever has waited longest comes first (no date goes last). */
export function sortQueue<T extends { status: PrintStatus; since: string | null }>(rows: T[]): T[] {
  return rows
    .map((row, i) => ({ row, i }))
    .sort((a, b) => {
      const byStatus = QUEUE_ORDER.indexOf(a.row.status) - QUEUE_ORDER.indexOf(b.row.status);
      if (byStatus !== 0) return byStatus;
      if (a.row.since && b.row.since && a.row.since !== b.row.since) return a.row.since < b.row.since ? -1 : 1;
      if (!!a.row.since !== !!b.row.since) return a.row.since ? -1 : 1;
      return a.i - b.i;
    })
    .map((x) => x.row);
}

/** The next banner waiting on the teacher after the current one, going round the list; never the current one. */
export function nextToCorrect<T extends { id: string; status: PrintStatus }>(rows: T[], currentId: string | null): T | null {
  const at = rows.findIndex((r) => r.id === currentId);
  const ordered = at < 0 ? rows : [...rows.slice(at + 1), ...rows.slice(0, at)];
  return ordered.find((r) => needsCorrection(r.status)) ?? null;
}

/* ---------------- Quick notes fed by the AI diagnosis ---------------- */

const plain = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Words that tie an AI annotation to one quick note, most specific first:
 * "fonte dos dados" under a chart is about the chart, not the font size.
 */
const TOPIC_WORDS: [QuickKey, RegExp][] = [
  ["secoes", /secao (ausente|faltando|obrigatoria)|secoes (ausentes|faltando|obrigatorias)|falta a secao|sem a secao|nao (tem|ha|possui|apresenta) (a )?secao/],
  ["modelo", /cabecalho|modelo oficial|\blogo\b|logotipo|codigo do projeto/],
  ["pessoa", /1a pessoa|primeira pessoa|3a pessoa|terceira pessoa|impessoal/],
  ["referencias", /referencia|\babnt\b|\bnbr\b|citac/],
  ["coerencia", /diverg|incoeren|projeto escrito|nao (corresponde|condiz)/],
  ["grafico", /grafico|\beixos?\b|legenda|tabela/],
  ["imagem", /imagem|imagens|\bfotos?\b|resolucao|borrad|pixel|nitid/],
  ["contraste", /contraste|cor de fundo|fundo (escuro|claro|colorido)/],
  ["texto", /muro de texto|excesso de texto|muito texto|texto corrido|blocos? de texto|texto (longo|extenso|denso)|paragrafos? (longo|extenso)/],
  ["fonte", /tipografia|serifa|\d\s?pt\b|\bfontes?\b|tamanho da letra/],
];

/** Which quick note an AI annotation belongs to: the topic the AI gave, or else the words of the note. */
export function annotationTopic(a: { section: string; note: string; topic?: string }): QuickKey | null {
  if (isQuickKey(a.topic)) return a.topic;
  const text = plain(`${a.section} ${a.note}`);
  return TOPIC_WORDS.find(([, re]) => re.test(text))?.[0] ?? null;
}

export type QuickFinding = {
  /** How many concrete occurrences the AI found in this banner. */
  count: number;
  /** The quick note already filled with what was found, ready for the teacher's feedback. */
  text: string;
};

const noEndDot = (s: string) => s.trim().replace(/[.;]+$/, "");

/**
 * What the AI diagnosis found for each quick note, in this group's banner.
 * A key is absent when the diagnosis found nothing for it. Never a score.
 */
export function quickFindings(f: BannerFeedback): Partial<Record<QuickKey, QuickFinding>> {
  const details = new Map<QuickKey, string[]>();
  const counts = new Map<QuickKey, number>();
  const add = (key: QuickKey, detail: string | null, n = 1) => {
    counts.set(key, (counts.get(key) ?? 0) + n);
    const d = detail ? noEndDot(detail) : "";
    if (!d) return;
    const list = details.get(key) ?? [];
    if (!list.some((x) => sameNote(x) === sameNote(d))) list.push(d);
    details.set(key, list);
  };

  if (f.sectionsMissing.length > 0)
    add("secoes", `${f.sectionsMissing.length === 1 ? "falta a seção" : "faltam as seções"} ${f.sectionsMissing.join(", ")}`, f.sectionsMissing.length);
  if (f.referencesFound < 3)
    add("referencias", f.referencesFound === 0 ? "nenhuma referência aparece" : `${f.referencesFound === 1 ? "aparece só 1 referência" : `aparecem só ${f.referencesFound} referências`}`);
  if (f.orphanCitations.length > 0)
    add("referencias", `citação e lista de referências não batem em ${f.orphanCitations.map(noEndDot).join(", ")}`, f.orphanCitations.length);
  for (const d of f.coherence.divergences) add("coerencia", d);

  const fromNotes = new Set<QuickKey>();
  for (const a of f.annotations) {
    if (a.severity === "destaque") continue;
    const key = annotationTopic(a);
    if (!key) continue;
    fromNotes.add(key);
    add(key, annotationNote(a));
  }
  // The yes/no checks count once, and only when no annotation already describes the problem.
  if (!f.templateOk && !fromNotes.has("modelo")) add("modelo", null);
  if (!f.thirdPersonOk && !fromNotes.has("pessoa")) add("pessoa", null);
  if (!f.coherence.aligned && !counts.has("coerencia")) add("coerencia", null);

  const out: Partial<Record<QuickKey, QuickFinding>> = {};
  for (const q of QUICK_NOTES) {
    const count = counts.get(q.key);
    if (!count) continue;
    const list = details.get(q.key) ?? [];
    out[q.key] = { count, text: list.length > 0 ? `${q.text} No banner de vocês: ${list.join("; ")}.` : q.text };
  }
  return out;
}

/* ---------------- AI suggestion for one quick note ---------------- */

export type BannerFix = {
  /** False when the AI looked for this problem in the banner and did not find it. */
  found: boolean;
  occurrences: { section: string; detail: string }[];
  /** Guidance addressed to the group, citing where the problem is. */
  note: string;
  /** Short before → after examples, only for problems in the text. */
  rewrites: { section: string; before: string; after: string }[];
};

/** One rewrite example as a sentence of the teacher's feedback. */
export function rewriteNote(r: { section: string; before: string; after: string }): string {
  const where = r.section.trim() ? `Em ${r.section.trim()}, em` : "Em";
  return `${where} vez de “${noEndDot(r.before)}”, escrevam “${noEndDot(r.after)}”.`;
}

/** The whole suggestion (guidance + examples) as one feedback note. */
export function fixNote(fix: Pick<BannerFix, "note" | "rewrites">): string {
  return [fix.note.trim(), ...fix.rewrites.map(rewriteNote)].filter(Boolean).join(" ");
}
