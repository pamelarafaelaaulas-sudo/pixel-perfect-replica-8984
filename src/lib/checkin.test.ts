import { describe, expect, it } from "vitest";
import { checkinMeaningfulWords, checkinPending, checkinProblems, checkinWeekStart } from "./checkin";

describe("weekly check-in reminder", () => {
  it("the week starts on Monday in the school's time zone", () => {
    expect(checkinWeekStart(new Date("2026-12-01T15:00:00Z"))).toBe("2026-11-30"); // Tuesday
    expect(checkinWeekStart(new Date("2026-12-06T20:00:00Z"))).toBe("2026-11-30"); // Sunday
    expect(checkinWeekStart(new Date("2026-12-07T12:00:00Z"))).toBe("2026-12-07"); // Monday
  });
  it("Monday 02:00 UTC is still Sunday night in Mato Grosso", () => {
    expect(checkinWeekStart(new Date("2026-12-07T02:00:00Z"))).toBe("2026-11-30");
  });
  it("reminds only while this week's check-in is missing", () => {
    const now = new Date("2026-12-01T15:00:00Z");
    expect(checkinPending([], now)).toBe(true);
    expect(checkinPending([{ week_start: "2026-11-23" }], now)).toBe(true);
    expect(checkinPending([{ week_start: "2026-11-23" }, { week_start: "2026-11-30" }], now)).toBe(false);
  });
});

describe("weekly check-in quality guard", () => {
  it("refuses evasive answers such as não, nenhum, nada, ok", () => {
    for (const t of ["não", "Nenhum", "nada", "ok", "sim", "não fizemos nada", "tudo certo, sem novidades", "aaaaaaa", "......", "123456"]) {
      expect(checkinProblems(t, "Vamos escrever a metodologia").progress, t).toBeDefined();
    }
  });
  it("accepts a real description of the week", () => {
    expect(checkinProblems("Pesquisamos três artigos sobre compostagem e fizemos o fichamento", "Escrever o objetivo geral")).toEqual({});
  });
  it("requires a real next step but leaves difficulties free", () => {
    const progress = "Montamos o experimento com as mudas de alface";
    expect(checkinProblems(progress, "").nextStep).toBeDefined();
    expect(checkinProblems(progress, "nenhum").nextStep).toBeDefined();
    expect(checkinProblems(progress, "Medir as mudas na sexta").nextStep).toBeUndefined();
  });
  it("counts each word once and ignores accents", () => {
    expect(checkinMeaningfulWords("pesquisa pesquisa PESQUISA pesquisa")).toBe(1);
    expect(checkinMeaningfulWords("Não, NÃO e nao")).toBe(0);
    expect(checkinMeaningfulWords("Introdução revisão método")).toBe(3);
  });
});
