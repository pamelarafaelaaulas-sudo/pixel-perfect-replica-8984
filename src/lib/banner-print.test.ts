import { describe, expect, it } from "vitest";
import { parseBannerFeedback } from "./banner-review";
import {
  appendNote,
  diagnosisNotes,
  printFileName,
  printStatus,
  reviewNotices,
  uniqueFileNames,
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
