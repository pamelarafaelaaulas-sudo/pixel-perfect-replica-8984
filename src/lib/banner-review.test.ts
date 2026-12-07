import { describe, expect, it } from "vitest";
import {
  BANNER_AXES,
  BANNER_CHECKLIST,
  bannerTotal,
  checklistComplete,
  clampAxis,
  criticalReasons,
  enforceTemplateRule,
  mentionsTemplateLeftover,
  TEMPLATE_COPY_REASON,
  mermaidFromSteps,
  parseBannerFeedback,
  MIN_RESPONSE_CHARS,
  responseProblem,
} from "./banner-review";
import { bimesterPenalties, projectLateness, resubmitLateness } from "./penalty";

describe("banner AI matrix", () => {
  it("weights the four axes 3.5 / 2.5 / 2.0 / 2.0, adding up to 10", () => {
    expect(BANNER_AXES.map((a) => a.max)).toEqual([3.5, 2.5, 2, 2]);
    expect(BANNER_AXES.reduce((s, a) => s + a.max, 0)).toBe(10);
  });

  it("keeps each axis within its own maximum before adding", () => {
    expect(clampAxis("results", 5)).toBe(3.5);
    expect(clampAxis("abnt", -1)).toBe(0);
    expect(
      bannerTotal([
        { key: "results", score: 9 },
        { key: "abnt", score: 2 },
        { key: "methodology", score: 1.5 },
        { key: "design", score: 2 },
      ]),
    ).toBe(9);
  });
});

describe("banner checklist lock", () => {
  it("has the 5 required items and unlocks only when all are ticked", () => {
    expect(BANNER_CHECKLIST).toHaveLength(5);
    const four = Object.fromEntries(BANNER_CHECKLIST.slice(0, 4).map((i) => [i.key, true]));
    expect(checklistComplete(four)).toBe(false);
    const all = Object.fromEntries(BANNER_CHECKLIST.map((i) => [i.key, true]));
    expect(checklistComplete(all)).toBe(true);
  });
});

describe("critical attention filter", () => {
  const ok = parseBannerFeedback({ referencesFound: 3, templateOk: true, coherence: { aligned: true }, annotations: [] });
  it("flags banners with fewer than 3 references", () => {
    expect(criticalReasons(ok)).toEqual([]);
    expect(criticalReasons({ ...ok, referencesFound: 2 })).toContain("Menos de 3 referências");
  });
  it("flags template changes and incoherence with the written project", () => {
    expect(criticalReasons({ ...ok, templateOk: false })).toContain("Modelo oficial alterado");
    expect(criticalReasons({ ...ok, coherence: { aligned: false, divergences: [] } })).toContain("Diverge do projeto escrito");
  });
});

describe("late banner resubmission", () => {
  it("Nota final = Nota bruta − dias de atraso × desconto por dia", () => {
    const r = resubmitLateness(
      [{ resubmit_due_at: "2026-11-10T23:59:00-04:00", resubmitted_at: "2026-11-12T10:00:00-04:00" }],
      0.5,
    );
    expect(r.days).toBe(2);
    expect(r.penalty).toBe(1);
  });

  it("keeps counting while the new version has not arrived", () => {
    const r = resubmitLateness(
      [{ resubmit_due_at: "2026-11-10T23:59:00-04:00", resubmitted_at: null }],
      0.5,
      new Date("2026-11-13T12:00:00-04:00"),
    );
    expect(r.days).toBe(3);
    expect(r.penalty).toBe(1.5);
  });

  it("comes off only the banner bimestre (3º)", () => {
    const { phases } = projectLateness({
      currentPhase: 13,
      perDay: 0.5,
      now: new Date("2026-11-20T12:00:00Z"),
      schedules: [{ phase_number: 13, due_date: "2026-11-01T12:00:00Z" }],
      submissions: Array.from({ length: 13 }, (_, i) => ({ phase_number: i + 1, submitted_at: "2026-10-30T12:00:00Z" })),
      bannerReviews: [{ resubmit_due_at: "2026-11-05T12:00:00Z", resubmitted_at: "2026-11-07T12:00:00Z" }],
    });
    const pen = bimesterPenalties(phases);
    expect(pen[3]).toBe(1);
    expect(pen[1]).toBe(0);
    expect(pen[2]).toBe(0);
  });
});

describe("methodology flowchart", () => {
  it("builds Mermaid graph TD code from the steps", () => {
    expect(mermaidFromSteps(["Coletar água", "Medir pH"])).toBe('graph TD\n  P1["Coletar água"]\n  P2["Medir pH"]\n  P1 --> P2');
  });
});

describe("V2 written answer", () => {
  it("blocks sending a new version without the group's answer", () => {
    expect(responseProblem("")).not.toBeNull();
    expect(responseProblem("   ")).not.toBeNull();
  });
  it("requires at least 20 characters", () => {
    expect(MIN_RESPONSE_CHARS).toBe(20);
    expect(responseProblem("Mudamos o título")).not.toBeNull();
    expect(responseProblem("Incluímos a 3ª referência e aumentamos a fonte.")).toBeNull();
  });
});

describe("zero tolerance for a banner that is still the model", () => {
  const scored = (r: number, a: number, m: number, d: number) =>
    [r, a, m, d].map((score, i) => ({ key: BANNER_AXES[i]!.key, label: BANNER_AXES[i]!.label, max: BANNER_AXES[i]!.max, score, comment: "" }));
  const own = parseBannerFeedback({
    referencesFound: 4,
    templateOk: true,
    coherence: { aligned: true },
    annotations: [
      { severity: "destaque", section: "Cabeçalho", note: "Modelo oficial mantido, com o código do projeto." },
      { severity: "atencao", section: "Resultados", note: "O gráfico está sem legenda nos eixos." },
    ],
  });

  it("leaves a banner made by the group untouched", () => {
    const r = enforceTemplateRule(scored(3, 2, 1.8, 1.5), own);
    expect(bannerTotal(r.axes)).toBe(8.3);
    expect(r.feedback.templateLeftovers).toEqual([]);
    expect(criticalReasons(r.feedback)).toEqual([]);
  });

  it("caps the grade at 2,5 when the AI lists leftover model content", () => {
    const r = enforceTemplateRule(scored(3, 2, 1.8, 1.5), own, ["Introdução: ainda é o texto de instrução do modelo"]);
    expect(r.axes.map((a) => a.score)).toEqual([0.5, 0.5, 0.5, 1]);
    expect(bannerTotal(r.axes)).toBe(2.5);
    expect(r.feedback.templateOk).toBe(false);
    expect(r.feedback.coherence.aligned).toBe(false);
    expect(criticalReasons(r.feedback)).toContain(TEMPLATE_COPY_REASON);
  });

  it("catches a lenient answer by its own remarks (the 8,3 case)", () => {
    const lenient = parseBannerFeedback({
      referencesFound: 3,
      templateOk: true,
      coherence: { aligned: true },
      annotations: [
        { severity: "atencao", section: "Introdução", note: "A introdução ainda é o texto de instrução do modelo." },
        { severity: "atencao", section: "Resultados", note: "Os gráficos são apenas ilustrativos do modelo Canva." },
        { severity: "atencao", section: "Cabeçalho", note: "O código COD.TURMA-001 é provisório." },
      ],
    });
    const r = enforceTemplateRule(scored(3, 2, 1.8, 1.5), lenient);
    expect(bannerTotal(r.axes)).toBeLessThanOrEqual(2.5);
    expect(r.feedback.templateLeftovers).toHaveLength(3);
    expect(r.feedback.annotations.every((a) => a.severity === "critico")).toBe(true);
  });

  it("never lowers a score that was already under the cap", () => {
    const r = enforceTemplateRule(scored(0, 0.2, 0.5, 0.4), own, ["Objetivos: texto padrão do modelo"]);
    expect(r.axes.map((a) => a.score)).toEqual([0, 0.2, 0.5, 0.4]);
  });

  it("does not mistake ordinary remarks for model leftovers", () => {
    expect(mentionsTemplateLeftover("Modelo oficial mantido, com logo e código.")).toBe(false);
    expect(mentionsTemplateLeftover("O gráfico está sem legenda.")).toBe(false);
    expect(mentionsTemplateLeftover("Os objetivos são o texto padrão do template.")).toBe(true);
    expect(mentionsTemplateLeftover("O projeto escrito continha textos genéricos de instrução, enquanto o banner apresentou dados.")).toBe(false);
  });
});
