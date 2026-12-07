import {
  BANNER_AXES,
  MIN_REFERENCES,
  SEVERITY_LABEL,
  criticalReasons,
  mermaidFromSteps,
  type BannerAxisScore,
  type BannerFeedback,
} from "./banner-review";
import { overlayMarks } from "./banner-overlay";
import { formatPoints } from "./penalty";

/** Pure model of the feedback PDF ("Devolutiva do banner"); `banner-report-pdf.ts` only draws it. */
export type ReportBlock =
  | { kind: "text"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "check"; ok: boolean; text: string }
  | { kind: "flow"; steps: string[] }
  | { kind: "code"; text: string }
  | { kind: "qa"; question: string; answer: string };

export type ReportSection = { title: string; blocks: ReportBlock[] };
export type BannerReport = { title: string; subtitle: string; meta: string[]; sections: ReportSection[] };

export type ReportRound = { round: number; notes: string; due: string; resubmittedAt: string | null; response: string | null };

export type BannerReportInput = {
  /** The group's copy never carries a grade or a score. */
  audience: "teacher" | "student";
  groupName: string;
  code: string | null;
  version: number;
  diagnosedAt: string;
  fileName: string | null;
  feedback: BannerFeedback;
  axes?: BannerAxisScore[];
  total?: number;
  /** Grade the teacher launched for the banner (3º bimestre), before lateness discounts. */
  grade: number | null;
  releasedAt: string | null;
  rounds: ReportRound[];
};

export function bannerReport(i: BannerReportInput): BannerReport {
  const f = i.feedback;
  const teacher = i.audience === "teacher";
  const sections: ReportSection[] = [];
  const add = (title: string, blocks: ReportBlock[]) => {
    if (blocks.length > 0) sections.push({ title, blocks });
  };

  const validation: ReportBlock[] = [];
  if (teacher) {
    validation.push({
      kind: "text",
      text:
        i.grade === null
          ? "Nota do banner (3º bimestre): ainda não lançada pela professora."
          : `Nota do banner lançada pela professora (3º bimestre): ${formatPoints(i.grade)}. Descontos por atraso e a nota do Diário de Bordo entram no fechamento do bimestre.`,
    });
  } else {
    validation.push({ kind: "text", text: "A nota oficial é a que a professora lança; ela aparece em “Notas” na página do projeto." });
  }
  validation.push(
    i.releasedAt
      ? { kind: "check", ok: true, text: `Banner liberado para a gráfica em ${i.releasedAt}.` }
      : { kind: "text", text: "Impressão: banner ainda não liberado para a gráfica." },
  );
  const reasons = criticalReasons(f);
  if (reasons.length > 0) validation.push({ kind: "text", text: `Corrigir antes de imprimir: ${reasons.join(" · ")}.` });
  for (const r of [...i.rounds].sort((a, b) => a.round - b.round)) {
    validation.push({
      kind: "text",
      text: `Devolutiva da versão ${r.round} — nova versão até ${r.due}${r.resubmittedAt ? `, reenviada em ${r.resubmittedAt}` : ", aguardando reenvio"}.`,
    });
    const lines = r.notes.split("\n").map((l) => l.replace(/^\s*[-•]\s*/, "").trim()).filter(Boolean);
    if (lines.length > 0) validation.push({ kind: "list", items: lines });
    if (r.response?.trim()) validation.push({ kind: "text", text: `Resposta do grupo: ${r.response.trim()}` });
  }
  add("Validação da professora", validation);

  if (teacher && i.total !== undefined) {
    add("Pré-avaliação da IA (sugestão, só para a professora)", [
      { kind: "text", text: `Nota sugerida: ${formatPoints(i.total)} de 10. Vale somente a nota que a professora valida ou digita.` },
      {
        kind: "list",
        items: BANNER_AXES.map((a) => {
          const s = i.axes?.find((x) => x.key === a.key);
          return `${a.label}: ${s ? formatPoints(s.score) : "—"} de ${formatPoints(a.max)}`;
        }),
      },
    ]);
  }

  const overview: ReportBlock[] = [];
  if (f.summary) overview.push({ kind: "text", text: f.summary });
  const comments = BANNER_AXES.flatMap((a) => {
    const c = f.axisComments.find((x) => x.key === a.key)?.comment;
    return c ? [`${a.label}: ${c}`] : [];
  });
  if (comments.length > 0) overview.push({ kind: "list", items: comments });
  add("Visão geral", overview);

  const checks: ReportBlock[] = [
    { kind: "check", ok: f.referencesFound >= MIN_REFERENCES, text: `${f.referencesFound} referência(s) encontrada(s) — mínimo de ${MIN_REFERENCES} na NBR 6023.` },
    { kind: "check", ok: f.sectionsMissing.length === 0, text: f.sectionsMissing.length === 0 ? "Todas as seções obrigatórias presentes." : `Falta: ${f.sectionsMissing.join(", ")}.` },
    { kind: "check", ok: f.templateOk, text: f.templateOk ? "Cabeçalho do modelo oficial mantido." : "Cabeçalho do modelo oficial alterado ou sem o código." },
    { kind: "check", ok: f.thirdPersonOk, text: f.thirdPersonOk ? "Texto em 3ª pessoa." : "Há trechos em 1ª pessoa." },
    { kind: "check", ok: f.coherence.aligned, text: f.coherence.aligned ? "Coerente com o projeto escrito." : "Diverge do projeto escrito." },
    { kind: "check", ok: f.orphanCitations.length === 0, text: f.orphanCitations.length === 0 ? "Sem citações órfãs." : "Há citações órfãs (citadas sem referência, ou referências nunca citadas)." },
  ];
  if (f.templateLeftovers.length > 0) checks.unshift({ kind: "check", ok: false, text: "O banner ainda traz conteúdo do modelo, sem o trabalho do grupo:" }, { kind: "list", items: f.templateLeftovers });
  if (f.coherence.divergences.length > 0) checks.push({ kind: "text", text: "Divergências com o projeto escrito:" }, { kind: "list", items: f.coherence.divergences });
  if (f.orphanCitations.length > 0) checks.push({ kind: "text", text: "Citações órfãs:" }, { kind: "list", items: f.orphanCitations });
  add("Check-up de coerência e ABNT", checks);

  // Same numbers as the marks drawn over the banner on page 1.
  add(
    "Anotações no banner",
    overlayMarks(f.annotations).length > 0
      ? [{ kind: "list", items: overlayMarks(f.annotations).map((m) => `${m.n}. [${SEVERITY_LABEL[m.severity]}]${m.section ? ` ${m.section}:` : ""} ${m.note}`) }]
      : [],
  );

  if (f.resubmission) {
    add("Auditoria do reenvio", [
      { kind: "text", text: `Mudou cerca de ${f.resubmission.changePercent}% em relação à versão anterior. ${f.resubmission.summary}` },
      ...f.resubmission.fixed.map((t): ReportBlock => ({ kind: "check", ok: true, text: t })),
      ...f.resubmission.pending.map((t): ReportBlock => ({ kind: "check", ok: false, text: t })),
    ]);
  }

  add("Discussão dos resultados: sugestões de reescrita", f.rewriteSuggestions.length > 0 ? [{ kind: "list", items: f.rewriteSuggestions }] : []);

  if (f.flowchartSteps.length > 0) {
    add("Fluxograma da metodologia", [
      { kind: "flow", steps: f.flowchartSteps },
      { kind: "text", text: "Código Mermaid (cole em mermaid.live ou no Canva para gerar o diagrama):" },
      { kind: "code", text: mermaidFromSteps(f.flowchartSteps) },
    ]);
  }

  const art: ReportBlock[] = [];
  if (f.visualIdeas.length > 0) art.push({ kind: "list", items: f.visualIdeas });
  f.canvaPrompts.forEach((p, n) => art.push({ kind: "text", text: `Prompt ${n + 1} para o Canva: ${p}` }));
  add("Direção de arte para o Canva", art);

  add(
    "Simulador da banca: perguntas prováveis",
    f.bancaQuestions.map((q, n): ReportBlock => ({ kind: "qa", question: `${n + 1}. ${q.question}`, answer: q.tip })),
  );
  add("Sugestões de título", f.titleSuggestions.length > 0 ? [{ kind: "list", items: f.titleSuggestions }] : []);

  return {
    title: "Devolutiva do banner científico",
    subtitle: [i.groupName.trim() || "Grupo", i.code].filter(Boolean).join(" · "),
    meta: [`Versão ${i.version}`, `Diagnóstico de ${i.diagnosedAt}`, ...(i.fileName ? [i.fileName] : []), teacher ? "Via da professora" : "Via do grupo"],
    sections,
  };
}

const SWAPS: [RegExp, string][] = [
  [/[\u2192\u21d2\u279c\u2794]/g, "->"],
  [/\u2190/g, "<-"],
  [/\u2265/g, ">="],
  [/\u2264/g, "<="],
  [/\u2260/g, "!="],
  [/\u2248/g, "~"],
  [/[\u2212\u2010\u2011]/g, "-"],
  [/[\u00a0\u2009\u202f\t]/g, " "],
  [/\u2713|\u2714|\u2705/g, "[ok]"],
];
/** Characters the PDF's built-in fonts can draw besides Latin-1 (curly quotes, dashes, bullet, euro…). */
const EXTRA = "\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178";

/** Text the PDF's built-in fonts can draw: accents stay, emojis and other symbols go. */
export function pdfSafe(text: string): string {
  let s = text.normalize("NFC");
  for (const [re, to] of SWAPS) s = s.replace(re, to);
  return [...s]
    .filter((ch) => {
      const c = ch.codePointAt(0)!;
      return ch === "\n" || (c >= 0x20 && c <= 0x7e) || (c >= 0xa1 && c <= 0xff) || EXTRA.includes(ch);
    })
    .join("")
    .replace(/ {2,}/g, " ");
}

/** "Devolutiva_NOME DO GRUPO_CÓDIGO_V2.pdf" */
export function reportFileName(groupName: string, code: string | null, version: number): string {
  const part = (s: string | null) =>
    (s ?? "")
      .normalize("NFC")
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80);
  return `${["Devolutiva", part(groupName) || "Grupo", part(code), `V${version}`].filter(Boolean).join("_")}.pdf`;
}
