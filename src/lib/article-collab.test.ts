import { describe, expect, it } from "vitest";
import { applyArticleOp, applyRemoteArticleOp, articleField, articlesInUse, mergeArticles, opMessages, parseArticleMessage, rebaseArticles, type ArticleOp } from "./article-collab";
import { createCollaborativeDraft, editDraft, localAddedCharacters, localDraftFields } from "./collaborative-draft";
import { parseArticles, type Article } from "./phases";

const art = (id: string, title = "", extra: Partial<Article> = {}): Article => ({ id, title, url: "", source_type: "Artigo", abnt_citation: "", ...extra });
const draft = (list: Article[]) => createCollaborativeDraft({ scientific_articles: list });
const local = (s: ReturnType<typeof draft>, op: ArticleOp) =>
  editDraft(s, "scientific_articles", applyArticleOp(s.values.scientific_articles, op), true);
const size = (v: Article[]) => v.reduce((n, a) => n + a.title.length, 0);

describe("source ids", () => {
  it("gives sources saved without id a stable one and keeps saved ids", () => {
    const list = parseArticles([{ title: "A" }, { title: "B", id: "x9" }, { title: "C", id: "x9" }]);
    expect(list.map((a) => a.id)).toEqual(["s0", "x9", "s2"]);
    expect(parseArticles([{ title: "A" }]).map((a) => a.id)).toEqual(["s0"]);
  });
});

describe("live messages", () => {
  it("round-trips each kind of operation", () => {
    const ops: ArticleOp[] = [
      { t: "set", id: "a", patch: { title: "Novo" } },
      { t: "add", article: art("b") },
      { t: "remove", id: "a" },
    ];
    for (const op of ops)
      for (const m of opMessages(op)) expect(parseArticleMessage(m.field, m.value)).toEqual(op);
    expect(opMessages({ t: "set", id: "a", patch: { title: "T", abnt_citation: "C" } }).map((m) => m.field))
      .toEqual([articleField("a", "title"), articleField("a", "abnt_citation")]);
    expect(parseArticleMessage("introduction", "x")).toBeNull();
  });
  it("tells which sources a teammate is filling", () => {
    const used = articlesInUse([{ name: "Ana", field: articleField("a", "title") }, { name: "Bia", field: "introduction" }, { name: "Caio", field: null }]);
    expect([...used]).toEqual([["a", "Ana"]]);
  });
});

describe("two students filling different sources", () => {
  it("shows the teammate's typing without making it local work", () => {
    const bia = applyRemoteArticleOp(draft([art("a"), art("b")]), { t: "set", id: "a", patch: { title: "Texto da Ana" } });
    expect(bia.values.scientific_articles[0]!.title).toBe("Texto da Ana");
    expect(localDraftFields(bia)).toEqual([]);
  });
  it("keeps both students' text and credits only the local characters", () => {
    let bia = local(draft([art("a"), art("b")]), { t: "set", id: "b", patch: { title: "Bia" } });
    bia = applyRemoteArticleOp(bia, { t: "set", id: "a", patch: { title: "Texto da Ana" } });
    expect(bia.values.scientific_articles.map((a) => a.title)).toEqual(["Texto da Ana", "Bia"]);
    expect(localAddedCharacters(bia, "scientific_articles", size)).toBe(3);
  });
  it("does not let a teammate overwrite a field with unsaved local text", () => {
    const bia = local(draft([art("a")]), { t: "set", id: "a", patch: { title: "Bia" } });
    const after = applyRemoteArticleOp(bia, { t: "set", id: "a", patch: { title: "Ana", year: "2020" } });
    expect(after.values.scientific_articles[0]).toMatchObject({ title: "Bia", year: "2020" });
  });
  it("follows a teammate adding and removing sources", () => {
    let bia = local(draft([art("a"), art("b")]), { t: "set", id: "b", patch: { title: "Bia" } });
    bia = applyRemoteArticleOp(bia, { t: "add", article: art("c", "Nova") });
    bia = applyRemoteArticleOp(bia, { t: "remove", id: "a" });
    expect(bia.values.scientific_articles.map((a) => a.id)).toEqual(["b", "c"]);
    expect(localAddedCharacters(bia, "scientific_articles", size)).toBe(3);
  });
  it("shows a teammate typing in a source added here and not saved yet", () => {
    const bia = local(draft([art("a")]), { t: "add", article: art("n") });
    const after = applyRemoteArticleOp(bia, { t: "set", id: "n", patch: { title: "Ana ajudou" } });
    expect(after.values.scientific_articles[1]!.title).toBe("Ana ajudou");
  });
  it("is clean again when the teammate's change matches the local one", () => {
    const bia = local(draft([art("a")]), { t: "remove", id: "a" });
    expect(localDraftFields(applyRemoteArticleOp(bia, { t: "remove", id: "a" }))).toEqual([]);
  });
});

describe("merge before saving", () => {
  const base = [art("a", "A"), art("b", "B")];
  it("saves only the fields changed here on top of the teammate's saved copy", () => {
    const mine = [art("a", "A"), art("b", "B da Bia")];
    const theirs = [art("a", "A da Ana", { year: "2021" }), art("b", "B")];
    expect(mergeArticles(base, mine, theirs)).toEqual([art("a", "A da Ana", { year: "2021" }), art("b", "B da Bia")]);
  });
  it("keeps sources added on each side and drops the ones removed", () => {
    const mine = [art("b", "B"), art("m", "Minha")];
    const theirs = [art("a", "A"), art("b", "B"), art("t", "Dela")];
    expect(mergeArticles(base, mine, theirs).map((a) => a.id)).toEqual(["b", "t", "m"]);
    expect(mergeArticles(base, base, [art("b", "B")]).map((a) => a.id)).toEqual(["b"]);
  });
  it("does not lose a source the user was changing when a teammate removed it", () => {
    expect(mergeArticles(base, [art("a", "A editado"), art("b", "B")], [art("b", "B")]).map((a) => a.title)).toEqual(["B", "A editado"]);
  });
  it("replays unsaved local work on the teammate's saved copy and credits only that work", () => {
    const bia = local(draft(base), { t: "set", id: "b", patch: { title: "B da Bia" } });
    const rebased = rebaseArticles(bia, [art("a", "A da Ana"), art("b", "B")]);
    expect(rebased.values.scientific_articles.map((a) => a.title)).toEqual(["A da Ana", "B da Bia"]);
    expect(localAddedCharacters(rebased, "scientific_articles", size)).toBe(7);
    expect(localDraftFields(rebaseArticles(bia, [art("a", "A"), art("b", "B da Bia")]))).toEqual([]);
  });
});
