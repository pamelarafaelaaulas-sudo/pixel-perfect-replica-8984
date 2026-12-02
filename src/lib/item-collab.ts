/**
 * Cell-level co-editing of the stage tables and charts (pure, tested). The draft key stays the
 * whole jsonb column, but teammates exchange one operation per cell, addressed by the item's
 * stable `id` and a dotted path ("title", "rows.2.1", "points.0.label"), so two students filling
 * different cells never overwrite each other.
 */
import type { CollaborativeDraft } from "./collaborative-draft";

export type Item = { id: string };
export type ItemOp =
  | { t: "set"; id: string; path: string; value: unknown }
  | { t: "add"; item: Item }
  | { t: "remove"; id: string };

const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isIdList = (v: unknown): v is Item[] => Array.isArray(v) && v.every((x) => isObject(x) && typeof x["id"] === "string");

/** Short id for a table or chart created on this screen (call from an event handler). */
export const newItemId = () => crypto.randomUUID().slice(0, 8);

/** Live-channel field name of one cell; also the presence "focus" name of that input. */
export const itemField = (column: string, id: string, path: string) => `${column}/${id}/${path}`;

/** Sets the value at an existing path; undefined when the path does not exist (e.g. a removed row). */
function setAt(node: unknown, path: string[], value: unknown): unknown {
  const [head, ...rest] = path;
  if (head === undefined) return value;
  if (Array.isArray(node)) {
    const i = Number(head);
    if (!Number.isInteger(i) || i < 0 || i >= node.length) return undefined;
    const child = setAt(node[i], rest, value);
    return child === undefined ? undefined : node.map((x, k) => (k === i ? child : x));
  }
  if (!isObject(node) || !Object.prototype.hasOwnProperty.call(node, head) || head === "id") return undefined;
  const child = setAt(node[head], rest, value);
  return child === undefined ? undefined : { ...node, [head]: child };
}

export function applyItemOp<I extends Item>(list: I[], op: ItemOp): I[] {
  if (op.t === "add") return list.some((x) => x.id === op.item.id) ? list : [...list, op.item as I];
  if (op.t === "remove") return list.filter((x) => x.id !== op.id);
  return list.map((x) => (x.id === op.id ? ((setAt(x, op.path.split("."), op.value) as I | undefined) ?? x) : x));
}

/** Message to broadcast for a local operation; one field per cell, so throttling keeps its last value. */
export function itemMessage(column: string, op: ItemOp): { field: string; value: unknown } {
  if (op.t === "add") return { field: itemField(column, op.item.id, "+"), value: op.item };
  if (op.t === "remove") return { field: itemField(column, op.id, "-"), value: null };
  return { field: itemField(column, op.id, op.path), value: op.value };
}

/** Reads a broadcast back into an operation; null when the field is not a cell of one of `columns`. */
export function parseItemMessage<C extends string>(columns: readonly C[], field: string, value: unknown): { column: C; op: ItemOp } | null {
  const [key, id, path, ...rest] = field.split("/");
  const column = columns.find((c) => c === key);
  if (!column || !id || !path || rest.length) return null;
  if (path === "-") return { column, op: { t: "remove", id } };
  if (path === "+") return isObject(value) && value["id"] === id ? { column, op: { t: "add", item: value as Item } } : null;
  return { column, op: { t: "set", id, path, value } };
}

/**
 * Three-way merge: what this user changed since `base` goes on top of the teammates' copy.
 * Lists of items merge by id; grids and point lists merge cell by cell, following the teammates'
 * size when they added or removed rows.
 */
export function merge3(base: unknown, mine: unknown, theirs: unknown): unknown {
  if (eq(mine, base)) return theirs;
  if (eq(theirs, base) || eq(mine, theirs)) return mine;
  if (Array.isArray(mine) && Array.isArray(theirs)) {
    const b = Array.isArray(base) ? base : [];
    if (isIdList(mine) && isIdList(theirs) && isIdList(b)) return mergeById(b, mine, theirs);
    const length = theirs.length !== b.length ? theirs.length : mine.length;
    return Array.from({ length }, (_, i) =>
      i >= mine.length ? theirs[i] : i >= theirs.length ? mine[i] : merge3(b[i], mine[i], theirs[i]));
  }
  if (isObject(mine) && isObject(theirs)) {
    const b = isObject(base) ? base : {};
    const out: Record<string, unknown> = {};
    for (const key of new Set([...Object.keys(theirs), ...Object.keys(mine)])) out[key] = merge3(b[key], mine[key], theirs[key]);
    return out;
  }
  return mine;
}

function mergeById(base: Item[], mine: Item[], theirs: Item[]): Item[] {
  const baseById = new Map(base.map((x) => [x.id, x]));
  const mineById = new Map(mine.map((x) => [x.id, x]));
  const theirIds = new Set(theirs.map((x) => x.id));
  const out: Item[] = [];
  for (const t of theirs) {
    const b = baseById.get(t.id);
    const m = mineById.get(t.id);
    if (!m) {
      if (!b) out.push(t); // added by a teammate
      continue; // removed here
    }
    out.push(b ? (merge3(b, m, t) as Item) : m);
  }
  for (const m of mine) {
    if (theirIds.has(m.id)) continue;
    const b = baseById.get(m.id);
    // Added here, or removed by a teammate while this user was still changing it.
    if (!b || !eq(m, b)) out.push(m);
  }
  return out;
}

/** Merge used right before saving: local changes since `base` over the copy teammates saved. */
export const mergeItems = <I extends Item>(base: I[], mine: I[], theirs: I[]): I[] => merge3(base, mine, theirs) as I[];

/**
 * A teammate's operation changes what is shown and the baseline alike, so it is never saved or
 * credited as local work. A cell this user has changed and not saved yet keeps the local text.
 */
export function applyRemoteItemOp<T extends object, K extends keyof T>(
  state: CollaborativeDraft<T>, column: K, op: ItemOp, normalize: (value: unknown) => T[K],
): CollaborativeDraft<T> {
  const mine = state.values[column] as Item[];
  const base = state.baselines[column] as Item[] | undefined;
  if (!base) return { ...state, values: { ...state.values, [column]: normalize(applyItemOp(mine, op)) } };
  if (op.t === "set" && !base.some((x) => x.id === op.id)) {
    // An item added here and not saved yet has no baseline to follow: just show the teammate's text.
    return { ...state, values: { ...state.values, [column]: normalize(applyItemOp(mine, op)) } };
  }
  const nextBase = normalize(applyItemOp(base, op));
  const merged = normalize(merge3(base, mine, nextBase));
  const baselines = { ...state.baselines };
  if (eq(merged, nextBase)) delete baselines[column];
  else baselines[column] = nextBase;
  return { values: { ...state.values, [column]: merged }, baselines };
}

/**
 * After teammates save, unsaved local work is replayed on top of their saved copy, which also
 * becomes the new baseline; this recovers live messages that never arrived.
 */
export function rebaseItems<T extends object, K extends keyof T>(state: CollaborativeDraft<T>, column: K, saved: T[K]): CollaborativeDraft<T> {
  const base = state.baselines[column];
  if (base === undefined || eq(base, saved)) return state;
  const merged = merge3(base, state.values[column], saved) as T[K];
  const baselines = { ...state.baselines };
  if (eq(merged, saved)) delete baselines[column];
  else baselines[column] = saved;
  return { values: { ...state.values, [column]: merged }, baselines };
}

/** Items a teammate is filling right now (from the focused field names), with the teammate's name. */
export function itemsInUse(peers: readonly { name: string; field: string | null }[], column: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const p of peers) {
    const [key, id] = (p.field ?? "").split("/");
    if (key === column && id) map.set(id, p.name);
  }
  return map;
}

/** Teammate whose cursor is in this exact cell. */
export const cellEditor = (peers: readonly { name: string; field: string | null }[], field: string) =>
  peers.find((p) => p.field === field)?.name;
