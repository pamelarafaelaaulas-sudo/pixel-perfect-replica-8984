import { normalizePhone } from "./reminders";
import type { BannerFeedback } from "./banner-review";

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
] as const;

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
