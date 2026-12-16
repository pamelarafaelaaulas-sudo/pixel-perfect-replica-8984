import { describe, expect, it } from "vitest";
import { formatResearchClassification, parseResearchClassification, researchOptions } from "./research-classification";

describe("CNPq cascading classification", () => {
  it("keeps subareas under their corresponding large area", () => {
    expect(researchOptions("BIO")).toContainEqual({ value: "Ecologia / Ecologia Aplicada", label: "Ecologia Aplicada", parent: "Ecologia" });
    expect(researchOptions("ENG").some((o) => o.parent === "Ecologia")).toBe(false);
    expect(formatResearchClassification("ENG", "Ecologia / Ecologia Aplicada")).toBe("Engenharias");
  });
  it("formats the saved field and reads historical classifications", () => {
    expect(formatResearchClassification("BIO", "Ecologia / Ecologia Aplicada")).toBe("Ciências Biológicas - Ecologia / Ecologia Aplicada");
    expect(parseResearchClassification("Ciências Biológicas - Ecologia")).toEqual({ code: "BIO", choice: "Ecologia", custom: false });
    expect(parseResearchClassification("Ciências Exatas - Matemática")).toEqual({ code: "EXA", choice: "Matemática", custom: false });
  });
  it("preserves custom and interdisciplinary text", () => {
    expect(parseResearchClassification("Saúde e tecnologia - Minha classificação").custom).toBe(true);
    expect(parseResearchClassification("Ciências Biológicas - Minha subárea")).toEqual({ code: "BIO", choice: "", custom: true });
    expect(parseResearchClassification("").custom).toBe(false);
  });
});