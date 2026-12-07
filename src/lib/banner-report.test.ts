import { describe, expect, it } from "vitest";
import { bannerReport, pdfSafe, reportFileName, type BannerReportInput } from "./banner-report";
import { parseBannerFeedback } from "./banner-review";

const feedback = parseBannerFeedback({
  summary: "Bom começo.",
  axisComments: [{ key: "abnt", comment: "Faltam referências." }],
  referencesFound: 2,
  sectionsMissing: ["Conclusão"],
  templateOk: true,
  thirdPersonOk: false,
  coherence: { aligned: false, divergences: ["Objetivo diferente do projeto"] },
  orphanCitations: ["SILVA, 2020"],
  annotations: [
    { severity: "atencao", section: "Geral", note: "Muito texto" },
    { severity: "critico", section: "Referências", note: "Só 2 referências", box: { x: 0.1, y: 0.8, w: 0.3, h: 0.1 } },
  ],
  rewriteSuggestions: ["Observou-se que…"],
  flowchartSteps: ["Coleta", "Análise"],
  canvaPrompts: ["Infográfico de etapas"],
  bancaQuestions: [{ question: "Por que este tema?", tip: "Cite o problema local." }],
  titleSuggestions: ["Título A"],
});

const base: BannerReportInput = {
  audience: "teacher",
  groupName: "Os Cientistas",
  code: "BIO-1A-03",
  version: 2,
  diagnosedAt: "07/12/2026 15:00",
  fileName: "banner.pdf",
  feedback,
  axes: [
    { key: "results", label: "R", max: 3.5, score: 2.8, comment: "" },
    { key: "abnt", label: "A", max: 2.5, score: 1.1, comment: "" },
    { key: "methodology", label: "M", max: 2, score: 1.6, comment: "" },
    { key: "design", label: "D", max: 2, score: 1.9, comment: "" },
  ],
  total: 7.4,
  grade: 8,
  releasedAt: null,
  rounds: [{ round: 1, notes: "- Incluam a 3ª referência\n- Reduzam o texto", due: "10/12/2026 23:59", resubmittedAt: null, response: null }],
};

const allText = (r: ReturnType<typeof bannerReport>) =>
  JSON.stringify(r);

describe("banner feedback report", () => {
  it("gives the teacher the launched grade and the AI suggestion", () => {
    const text = allText(bannerReport(base));
    expect(text).toContain("7,4");
    expect(text).toContain("8,0");
    expect(text).toContain("2,8");
  });

  it("never puts a grade or a score in the group's copy", () => {
    const r = bannerReport({ ...base, audience: "student" });
    const text = allText(r);
    for (const n of ["7,4", "8,0", "2,8", "1,1", "1,6", "1,9"]) expect(text).not.toContain(n);
    expect(r.sections.some((s) => /IA/.test(s.title))).toBe(false);
    expect(r.meta).toContain("Via do grupo");
  });

  it("lists the annotations with the same numbers drawn over the banner", () => {
    const notes = bannerReport(base).sections.find((s) => s.title === "Anotações no banner")!.blocks[0]!;
    expect(notes).toEqual({ kind: "list", items: ["1. [Crítico] Referências: Só 2 referências", "2. [Atenção] Geral: Muito texto"] });
  });

  it("brings the teacher's feedback rounds, the checks, the flowchart with Mermaid code and the banca questions", () => {
    const r = bannerReport(base);
    expect(r.sections.map((s) => s.title)).toEqual([
      "Validação da professora",
      "Pré-avaliação da IA (sugestão, só para a professora)",
      "Visão geral",
      "Check-up de coerência e ABNT",
      "Anotações no banner",
      "Discussão dos resultados: sugestões de reescrita",
      "Fluxograma da metodologia",
      "Direção de arte para o Canva",
      "Simulador da banca: perguntas prováveis",
      "Sugestões de título",
    ]);
    const text = allText(r);
    expect(text).toContain("Incluam a 3ª referência");
    expect(text).toContain("graph TD");
    expect(text).toContain("Menos de 3 referências");
  });

  it("keeps accents and drops what the PDF fonts cannot draw", () => {
    expect(pdfSafe("Ação → “citação” ≥ 3 🎉 – ok")).toBe("Ação -> “citação” >= 3 – ok");
  });

  it("names the file after the group, the code and the version", () => {
    expect(reportFileName("Os Cientistas", "BIO-1A-03", 2)).toBe("Devolutiva_Os Cientistas_BIO-1A-03_V2.pdf");
    expect(reportFileName("A/B: teste?", null, 1)).toBe("Devolutiva_A B teste_V1.pdf");
  });
});
