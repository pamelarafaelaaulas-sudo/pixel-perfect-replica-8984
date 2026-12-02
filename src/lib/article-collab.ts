/**
 * Cell-level co-editing of the stage-2 sources (pure, tested). The draft key stays the whole
 * `scientific_articles` array, but teammates exchange one operation per source field, addressed
 * by the source's stable `id`, so two students filling different sources never overwrite each other.
 */
import type { Article } from "./phases";
import type { CollaborativeDraft } from "./collaborative-draft";

export const ARTICLES_KEY = "scientific_articles";

export type ArticleOp =
  | { t: "set"; id: string; patch: Partial<Article> }
  | { t: "add"; article: Article }
  | { t: "remove"; id: string };

type Cells = Record<string, unknown>;
const cells = (a: Article) => a as unknown as Cells;
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? "") === JSON.stringify(b ?? "");
const equalLists = (a: Article[], b: Article[]) => JSON.stringify(a) === JSON.stringify(b);

/** Live-channel field name of one source field; also the presence "focus" name of that input. */
export const articleField = (id: string, prop: string) => `${ARTICLES_KEY}/${id}/${prop}`;

export function applyArticleOp(list: Article[], op: ArticleOp): Article[] {
  if (op.t === "add") return list.some((a) => a.id === op.article.id) ? list : [...list, op.article];
  if (op.t === "remove") return list.filter((a) => a.id !== op.id);
  return list.map((a) => (a.id === op.id ? { ...a, ...op.patch } : a));
}

/** Messages to broadcast for a local operation: one per changed field, so throttling keeps the last value of each. */
export function opMessages(op: ArticleOp): { field: string; value: unknown }[] {
  if (op.t === "add") return [{ field: articleField(op.article.id ?? "", "+"), value: op.article }];
  if (op.t === "remove") return [{ field: articleField(op.id, "-"), value: null }];
  return Object.entries(op.patch).map(([prop, value]) => ({ field: articleField(op.id, prop), value }));
}

/** Reads a broadcast back into an operation; null when the field is not a source field. */
export function parseArticleMessage(field: string, value: unknown): ArticleOp | null {
  const [key, id, prop, ...rest] = field.split("/");
  if (key !== ARTICLES_KEY || !id || !prop || rest.length) return null;
  if (prop === "-") return { t: "remove", id };
  if (prop === "+") {
    const article = value as Article | null;
    return article && typeof article === "object" && article.id === id ? { t: "add", article } : null;
  }
  return { t: "set", id, patch: { [prop]: value } as Partial<Article> };
}

/**
 * A teammate's operation changes what is shown and the baseline alike, so it is never saved or
 * credited as local work. A field this user has changed and not saved yet keeps the local text.
 */
export function applyRemoteArticleOp<T extends { scientific_articles: Article[] }>(
  state: CollaborativeDraft<T>, op: ArticleOp,
): CollaborativeDraft<T> {
  const mine = state.values.scientific_articles;
  const base = state.baselines.scientific_articles as Article[] | undefined;
  let effective = op;
  if (op.t === "set" && base) {
    const m = mine.find((a) => a.id === op.id);
    const b = base.find((a) => a.id === op.id);
    if (m && !b) {
      // A source added here and not saved yet has no baseline to follow: just show the teammate's text.
      return { ...state, values: { ...state.values, scientific_articles: applyArticleOp(mine, op) } };
    }
    if (m && b) {
      const kept = Object.entries(op.patch).filter(([prop]) => same(cells(m)[prop], cells(b)[prop]));
      if (kept.length === 0) return state;
      effective = { t: "set", id: op.id, patch: Object.fromEntries(kept) as Partial<Article> };
    }
  }
  const values = { ...state.values, scientific_articles: applyArticleOp(mine, effective) };
  if (!base) return { ...state, values };
  const nextBase = applyArticleOp(base, effective);
  const baselines = { ...state.baselines };
  if (equalLists(values.scientific_articles, nextBase)) delete baselines.scientific_articles;
  else baselines.scientific_articles = nextBase as T["scientific_articles"];
  return { values, baselines };
}

/**
 * Three-way merge used right before saving: only the fields this user changed since `base`
 * replace the copy saved by teammates (`theirs`); everything else follows the saved copy.
 */
export function mergeArticles(base: Article[], mine: Article[], theirs: Article[]): Article[] {
  const baseById = new Map(base.map((a) => [a.id, a]));
  const mineById = new Map(mine.map((a) => [a.id, a]));
  const theirIds = new Set(theirs.map((a) => a.id));
  const out: Article[] = [];
  for (const t of theirs) {
    const b = baseById.get(t.id);
    const m = mineById.get(t.id);
    if (!m) {
      if (!b) out.push(t); // added by a teammate
      continue; // removed here
    }
    if (!b) { out.push(m); continue; }
    const merged: Cells = { ...cells(t) };
    for (const prop of new Set([...Object.keys(m), ...Object.keys(b)]))
      if (!same(cells(m)[prop], cells(b)[prop])) merged[prop] = cells(m)[prop];
    out.push(merged as unknown as Article);
  }
  for (const m of mine) {
    if (theirIds.has(m.id)) continue;
    const b = baseById.get(m.id);
    // Added here, or removed by a teammate while this user was still changing it.
    if (!b || !same(m, b)) out.push(m);
  }
  return out;
}

/** Sources a teammate is filling right now (from the focused field names), with the teammate's name. */
export function articlesInUse(peers: readonly { name: string; field: string | null }[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const p of peers) {
    const [key, id] = (p.field ?? "").split("/");
    if (key === ARTICLES_KEY && id) map.set(id, p.name);
  }
  return map;
}

/**
 * After teammates save, unsaved local work is replayed on top of their saved copy, which also
 * becomes the new baseline; this recovers live messages that never arrived.
 */
export function rebaseArticles<T extends { scientific_articles: Article[] }>(
  state: CollaborativeDraft<T>, saved: Article[],
): CollaborativeDraft<T> {
  const base = state.baselines.scientific_articles as Article[] | undefined;
  if (!base || equalLists(base, saved)) return state;
  const merged = mergeArticles(base, state.values.scientific_articles, saved);
  const baselines = { ...state.baselines };
  if (equalLists(merged, saved)) delete baselines.scientific_articles;
  else baselines.scientific_articles = saved as T["scientific_articles"];
  return { values: { ...state.values, scientific_articles: merged }, baselines };
}
