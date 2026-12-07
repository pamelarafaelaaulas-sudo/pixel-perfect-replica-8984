import { describe, expect, it } from "vitest";
import { parseBannerFeedback } from "./banner-review";
import {
  appendNote,
  annotationTopic,
  fixNote,
  quickFindings,
  diagnosisNotes,
  printFileName,
  printStatus,
  reviewNotices,
  uniqueFileNames,
  bannerSituation,
  needsCorrection,
  nextToCorrect,
  sortQueue,
} from "./banner-print";

describe("printFileName", () => {
  it("is GROUP NAME_PROJECT CODE with the original extension", () => {
    expect(printFileName("Ana Lima, Beatriz Souza e Carlos Dias", "EXA-2A-03", "banner_final_v2.pdf")).toBe(
      "Ana Lima, Beatriz Souza e Carlos Dias_EXA-2A-03.pdf",
    );
    expect(printFileName("João Ávila", "BIO-9B-12", "foto.JPEG")).toBe("João Ávila_BIO-9B-12.jpg");
    expect(printFileName("Grupo", "SAU-1C-01", "arte.png")).toBe("Grupo_SAU-1C-01.png");
  });

  it("removes characters that break file names and never ends in a dot", () => {
    expect(printFileName('Ana/Bia: "os melhores"?  ', "HUM-3A-07", null)).toBe("Ana Bia os melhores_HUM-3A-07.pdf");
    expect(printFileName("Grupo...", "ENG-2B-04", "x")).toBe("Grupo_ENG-2B-04.pdf");
  });

  it("still names the file when the code or the name is missing", () => {
    expect(printFileName("Ana e Bia", null, "a.pdf")).toBe("Ana e Bia.pdf");
    expect(printFileName("", "AGR-1A-02", "a.pdf")).toBe("AGR-1A-02.pdf");
    expect(printFileName(null, null, null)).toBe("Banner.pdf");
  });
});

describe("uniqueFileNames", () => {
  it("numbers repeated names instead of overwriting", () => {
    expect(uniqueFileNames(["A_X-01.pdf", "a_x-01.pdf", "B_X-02.pdf", "A_X-01.pdf"])).toEqual([
      "A_X-01.pdf",
      "a_x-01 (2).pdf",
      "B_X-02.pdf",
      "A_X-01 (3).pdf",
    ]);
  });
});

describe("appendNote", () => {
  it("adds each correction on its own line and never twice", () => {
    const one = appendNote("", "Aumentem a fonte.");
    expect(one).toBe("- Aumentem a fonte.");
    const two = appendNote(one, "Revisem as referências.");
    expect(two).toBe("- Aumentem a fonte.\n- Revisem as referências.");
    expect(appendNote(two, "  aumentem   a fonte. ")).toBe(two);
    expect(appendNote("Bom trabalho!\n", "Falta legenda.")).toBe("Bom trabalho!\n- Falta legenda.");
  });
});

describe("diagnosisNotes", () => {
  it("offers the problems, never the praise", () => {
    const f = parseBannerFeedback({
      sectionsMissing: ["Conclusão"],
      templateOk: true,
      thirdPersonOk: true,
      orphanCitations: ["SILVA, 2020"],
      coherence: { aligned: false, divergences: ["O objetivo do banner é outro."] },
      annotations: [
        { severity: "critico", section: "Resultados", note: "Gráfico sem eixos." },
        { severity: "destaque", section: "Introdução", note: "Texto claro." },
      ],
    });
    const notes = diagnosisNotes(f);
    expect(notes).toEqual([
      "Incluam a(s) seção(ões) que falta(m): Conclusão.",
      "Coloquem nas Referências as obras citadas no texto que não aparecem na lista: SILVA, 2020.",
      "Alinhem com o projeto escrito: O objetivo do banner é outro.",
      "Resultados: Gráfico sem eixos.",
    ]);
  });
});

describe("reviewNotices", () => {
  it("writes one message per member with a valid WhatsApp, naming code, version and deadline", () => {
    const out = reviewNotices(
      [
        { name: "Ana Lima", whatsapp: "(65) 99287-0578" },
        { name: "Beto", whatsapp: "123" },
        { name: "Caio", whatsapp: null },
      ],
      { code: "EXA-2A-03", version: 2, due: "10/12/2026 às 23:59", teacherName: "Pâmela" },
    );
    expect(out).toHaveLength(1);
    expect(out[0]!.phone).toBe("5565992870578");
    expect(out[0]!.text).toContain("Olá, Ana!");
    expect(out[0]!.text).toContain("EXA-2A-03");
    expect(out[0]!.text).toContain("10/12/2026 às 23:59");
    expect(out[0]!.text).toContain("versão 2");
  });
});

describe("printStatus", () => {
  const open = { resubmitted_at: null };
  const answered = { resubmitted_at: "2026-12-01T10:00:00Z" };
  it("follows the banner to the print shop", () => {
    expect(printStatus({ hasFile: false, approved: false, reviews: [] })).toBe("sem_arquivo");
    expect(printStatus({ hasFile: true, approved: false, reviews: [] })).toBe("analise");
    expect(printStatus({ hasFile: true, approved: false, reviews: [answered, open] })).toBe("ajustes");
    expect(printStatus({ hasFile: true, approved: false, reviews: [answered] })).toBe("reavaliar");
    expect(printStatus({ hasFile: true, approved: true, reviews: [answered] })).toBe("liberado");
  });
});

describe("quickFindings", () => {
  const base = parseBannerFeedback({ referencesFound: 5 });

  it("finds nothing in a banner the AI approved", () => {
    expect(quickFindings(base)).toEqual({});
  });

  it("fills the references note with the orphan citation and the count", () => {
    const f = quickFindings({ ...base, referencesFound: 2, orphanCitations: ["Silva (2023)", "Santos (2021)"] });
    expect(f.referencias?.count).toBe(3);
    expect(f.referencias?.text).toContain("Revisem as referências");
    expect(f.referencias?.text).toContain("aparecem só 2 referências");
    expect(f.referencias?.text).toContain("Silva (2023), Santos (2021)");
    expect(f.fonte).toBeUndefined();
  });

  it("names the missing sections and each divergence from the written project", () => {
    const f = quickFindings({
      ...base,
      sectionsMissing: ["Conclusão", "Referências"],
      coherence: { aligned: false, divergences: ["O objetivo geral do banner fala de lixo plástico; o projeto, de resíduos eletrônicos."] },
    });
    expect(f.secoes).toMatchObject({ count: 2 });
    expect(f.secoes?.text).toContain("faltam as seções Conclusão, Referências");
    expect(f.coerencia?.count).toBe(1);
    expect(f.coerencia?.text).toContain("lixo plástico");
  });

  it("sorts annotations by the AI topic, or by their words in older diagnoses, and skips praise", () => {
    const f = quickFindings({
      ...base,
      thirdPersonOk: false,
      annotations: [
        { severity: "atencao", section: "Metodologia", note: "Trecho em 1ª pessoa: “nós entrevistamos 50 alunos”." },
        { severity: "atencao", section: "Resultados", note: "O gráfico 2 está sem legenda e sem a fonte dos dados." },
        { severity: "atencao", section: "Introdução", note: "Parágrafo único com 180 palavras.", topic: "texto" },
        { severity: "destaque", section: "Design", note: "Ótimo contraste entre texto e fundo." },
      ],
    });
    expect(f.pessoa?.count).toBe(1);
    expect(f.pessoa?.text).toContain("nós entrevistamos 50 alunos");
    expect(f.grafico?.count).toBe(1);
    expect(f.fonte).toBeUndefined();
    expect(f.texto?.text).toContain("Introdução: Parágrafo único com 180 palavras");
    expect(f.contraste).toBeUndefined();
  });

  it("still flags a yes/no check that has no annotation", () => {
    const f = quickFindings({ ...base, templateOk: false });
    expect(f.modelo?.count).toBe(1);
    expect(f.modelo?.text).toContain("Restaurem o cabeçalho");
  });

  it("leaves unrelated annotations out of every quick note", () => {
    expect(annotationTopic({ section: "Conclusão", note: "Respondam à pergunta norteadora." })).toBeNull();
  });
});

describe("fixNote", () => {
  it("joins the guidance and the rewrite examples into one feedback note", () => {
    expect(
      fixNote({
        note: "Na Metodologia há dois trechos em 1ª pessoa.",
        rewrites: [{ section: "Metodologia", before: "nós entrevistamos 50 alunos.", after: "foram entrevistados 50 alunos." }],
      }),
    ).toBe(
      "Na Metodologia há dois trechos em 1ª pessoa. Em Metodologia, em vez de “nós entrevistamos 50 alunos”, escrevam “foram entrevistados 50 alunos”.",
    );
  });
});

describe("correction queue", () => {
  const rows = [
    { id: "livre", status: "liberado" as const, since: null },
    { id: "v2", status: "reavaliar" as const, since: "2026-10-03T10:00:00Z" },
    { id: "novo-recente", status: "analise" as const, since: "2026-10-05T10:00:00Z" },
    { id: "sem", status: "sem_arquivo" as const, since: null },
    { id: "ajuste", status: "ajustes" as const, since: null },
    { id: "novo-antigo", status: "analise" as const, since: "2026-10-01T10:00:00Z" },
    { id: "novo-sem-data", status: "analise" as const, since: null },
  ];

  it("puts what waits on the teacher first, oldest wait first", () => {
    expect(sortQueue(rows).map((r) => r.id)).toEqual([
      "novo-antigo",
      "novo-recente",
      "novo-sem-data",
      "v2",
      "ajuste",
      "livre",
      "sem",
    ]);
  });

  it("only a first file or a new version waits on the teacher", () => {
    expect(needsCorrection("analise")).toBe(true);
    expect(needsCorrection("reavaliar")).toBe(true);
    expect(needsCorrection("ajustes")).toBe(false);
    expect(needsCorrection("liberado")).toBe(false);
    expect(needsCorrection("sem_arquivo")).toBe(false);
  });

  it("finds the next banner to correct, going round and skipping the current one", () => {
    const q = sortQueue(rows);
    expect(nextToCorrect(q, "novo-antigo")?.id).toBe("novo-recente");
    expect(nextToCorrect(q, "v2")?.id).toBe("novo-antigo");
    expect(nextToCorrect(q, null)?.id).toBe("novo-antigo");
    expect(nextToCorrect([{ id: "a", status: "analise" as const }], "a")).toBeNull();
    expect(nextToCorrect([{ id: "a", status: "liberado" as const }], null)).toBeNull();
  });
});

describe("bannerSituation", () => {
  const now = new Date("2026-10-10T12:00:00Z");
  const file = { hasFile: true, approved: false };

  it("a sent feedback round turns the banner into 'Requer ajustes' with the V2 deadline", () => {
    const before = bannerSituation({ ...file, reviews: [] }, now);
    expect(before.status).toBe("analise");
    expect(before.dueAt).toBeNull();
    const after = bannerSituation({ ...file, reviews: [{ resubmit_due_at: "2026-10-17T21:00:00Z", resubmitted_at: null }] }, now);
    expect(after.status).toBe("ajustes");
    expect(after.label).toBe("Requer ajustes");
    expect(after.version).toBe(2);
    expect(after.dueAt).toBe("2026-10-17T21:00:00Z");
    expect(after.overdue).toBe(false);
    expect(after.detail).toMatch(/^V2 até /);
  });

  it("follows a changed deadline and marks it overdue once it passes", () => {
    const s = bannerSituation({ ...file, reviews: [{ resubmit_due_at: "2026-10-09T21:00:00Z", resubmitted_at: null }] }, now);
    expect(s.overdue).toBe(true);
    expect(s.detail).toMatch(/^V2 atrasada/);
  });

  it("asks for V3 in a second round and drops the deadline when the group answers or the round is cancelled", () => {
    const answered = { resubmit_due_at: "2026-10-05T21:00:00Z", resubmitted_at: "2026-10-04T10:00:00Z" };
    const second = bannerSituation({ ...file, reviews: [answered, { resubmit_due_at: "2026-10-20T21:00:00Z", resubmitted_at: null }] }, now);
    expect(second.version).toBe(3);
    expect(second.dueAt).toBe("2026-10-20T21:00:00Z");
    const back = bannerSituation({ ...file, reviews: [answered] }, now);
    expect(back.status).toBe("reavaliar");
    expect(back.dueAt).toBeNull();
    expect(back.detail).toBe("V2 entregue");
    expect(bannerSituation({ ...file, reviews: [] }, now).detail).toBeNull();
  });

  it("a released banner has no deadline", () => {
    const s = bannerSituation({ hasFile: true, approved: true, reviews: [] }, now);
    expect(s.status).toBe("liberado");
    expect(s.dueAt).toBeNull();
  });
});
