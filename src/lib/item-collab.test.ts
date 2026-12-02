import { describe, expect, it } from "vitest";
import { createCollaborativeDraft, editDraft, localDraftFields } from "./collaborative-draft";
import { applyItemOp, applyRemoteItemOp, itemMessage, itemsInUse, mergeItems, parseItemMessage, rebaseItems, type ItemOp } from "./item-collab";
import { parseTables, type ResultTable } from "./result-tables";
import { parseCharts, type StageChart } from "./stage-charts";

const table = (id: string, rows: string[][]): ResultTable => ({ id, title: "", source: "", rows });
const grid = () => [["A", "B"], ["", ""], ["", ""]];
type Draft = { results_tables: ResultTable[]; results_charts: StageChart[] };
const start = (): Draft => ({ results_tables: [table("t1", grid())], results_charts: [] });
const cell = (id: string, path: string, value: unknown): ItemOp => ({ t: "set", id, path, value });
const local = (s: ReturnType<typeof createCollaborativeDraft<Draft>>, op: ItemOp) =>
  editDraft(s, "results_tables", applyItemOp(s.values.results_tables, op), true);

describe("table and chart co-editing", () => {
  it("changes one cell and ignores a cell that no longer exists", () => {
    const list = [table("t1", grid())];
    expect(applyItemOp(list, cell("t1", "rows.1.0", "7"))[0]?.rows[1]).toEqual(["7", ""]);
    expect(applyItemOp(list, cell("t1", "rows.9.0", "7"))).toEqual(list);
    expect(applyItemOp(list, cell("t1", "__proto__.x", "7"))).toEqual(list);
  });

  it("round-trips a cell through the live channel", () => {
    const op = cell("t1", "rows.2.1", "9");
    const m = itemMessage("results_tables", op);
    expect(m.field).toBe("results_tables/t1/rows.2.1");
    expect(parseItemMessage(["results_tables"], m.field, m.value)).toEqual({ column: "results_tables", op });
    expect(parseItemMessage(["results_tables"], "scientific_articles/s0/title", "x")).toBeNull();
    expect(parseItemMessage(["results_tables"], "results_tables", [])).toBeNull();
  });

  it("shows a teammate's cell without counting it as local work", () => {
    const s = applyRemoteItemOp(createCollaborativeDraft(start()), "results_tables", cell("t1", "rows.1.0", "7"), parseTables);
    expect(s.values.results_tables[0]?.rows[1]?.[0]).toBe("7");
    expect(localDraftFields(s)).toEqual([]);
  });

  it("keeps both students' cells when they type in the same table", () => {
    let s = local(createCollaborativeDraft(start()), cell("t1", "rows.1.0", "meu"));
    s = applyRemoteItemOp(s, "results_tables", cell("t1", "rows.2.1", "dela"), parseTables);
    expect(s.values.results_tables[0]?.rows).toEqual([["A", "B"], ["meu", ""], ["", "dela"]]);
    // A teammate typing over my unsaved cell does not replace it here.
    s = applyRemoteItemOp(s, "results_tables", cell("t1", "rows.1.0", "outro"), parseTables);
    expect(s.values.results_tables[0]?.rows[1]?.[0]).toBe("meu");
    // Saving sends only my cell on top of what she saved.
    const saved = [table("t1", [["A", "B"], ["", ""], ["", "dela salvo"]])];
    const merged = mergeItems(s.baselines.results_tables ?? [], s.values.results_tables, saved);
    expect(merged[0]?.rows).toEqual([["A", "B"], ["meu", ""], ["", "dela salvo"]]);
  });

  it("keeps my cell when a teammate adds a row or a table", () => {
    let s = local(createCollaborativeDraft(start()), cell("t1", "rows.1.0", "meu"));
    s = applyRemoteItemOp(s, "results_tables", cell("t1", "rows", [...grid(), ["nova", ""]]), parseTables);
    expect(s.values.results_tables[0]?.rows).toEqual([["A", "B"], ["meu", ""], ["", ""], ["nova", ""]]);
    s = applyRemoteItemOp(s, "results_tables", { t: "add", item: table("t2", grid()) }, parseTables);
    expect(s.values.results_tables.map((t) => t.id)).toEqual(["t1", "t2"]);
    s = applyRemoteItemOp(s, "results_tables", { t: "remove", id: "t2" }, parseTables);
    expect(s.values.results_tables.map((t) => t.id)).toEqual(["t1"]);
  });

  it("replays unsaved work over what a teammate saved", () => {
    const mine = local(createCollaborativeDraft(start()), cell("t1", "title", "pH"));
    const saved = [table("t1", [["A", "B"], ["1", "2"], ["", ""]]), table("t2", grid())];
    const s = rebaseItems(mine, "results_tables", saved);
    expect(s.values.results_tables[0]).toEqual({ ...saved[0], title: "pH" });
    expect(s.values.results_tables[1]?.id).toBe("t2");
    expect(s.baselines.results_tables).toEqual(saved);
    expect(rebaseItems(createCollaborativeDraft(start()), "results_tables", saved).values).toEqual(start());
  });

  it("merges chart points one by one", () => {
    const chart = parseCharts([{ id: "g1", title: "", points: [{ label: "", value: "" }, { label: "", value: "" }] }]);
    let s = createCollaborativeDraft<Draft>({ results_tables: [], results_charts: chart });
    s = editDraft(s, "results_charts", applyItemOp(s.values.results_charts, cell("g1", "points.0.label", "Sol")), true);
    s = applyRemoteItemOp(s, "results_charts", cell("g1", "points.1.value", "4"), parseCharts);
    expect(s.values.results_charts[0]?.points).toEqual([{ label: "Sol", value: "" }, { label: "", value: "4" }]);
    // Junk from the channel is normalized, never trusted.
    s = applyRemoteItemOp(s, "results_charts", cell("g1", "type", "radar"), parseCharts);
    expect(s.values.results_charts[0]?.type).toBe("bar");
  });

  it("tells which table a teammate is in", () => {
    const peers = [{ name: "Ana Lima", field: "results_tables/t1/rows.1.0" }, { name: "Bia", field: "theme" }];
    expect([...itemsInUse(peers, "results_tables")]).toEqual([["t1", "Ana Lima"]]);
    expect(itemsInUse(peers, "results_charts").size).toBe(0);
  });
});
