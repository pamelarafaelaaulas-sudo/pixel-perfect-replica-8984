import type { Severity } from "./banner-review";

/** Where a note sits on page 1 of the banner, as fractions (0–1) of its width and height. */
export type Box = { x: number; y: number; w: number; h: number };

const MIN_SIDE = 0.012;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function tidy(x0: number, y0: number, x1: number, y1: number): Box | null {
  if (![x0, y0, x1, y1].every(Number.isFinite)) return null;
  const left = clamp01(Math.min(x0, x1));
  const top = clamp01(Math.min(y0, y1));
  const w = Math.max(MIN_SIDE, clamp01(Math.max(x0, x1)) - left);
  const h = Math.max(MIN_SIDE, clamp01(Math.max(y0, y1)) - top);
  // A box over the whole page marks nothing.
  if (w > 0.95 && h > 0.95) return null;
  const r4 = (n: number) => Math.round(n * 10000) / 10000;
  return { x: r4(Math.min(left, 1 - w)), y: r4(Math.min(top, 1 - h)), w: r4(w), h: r4(h) };
}

/** The AI answers [ymin, xmin, ymax, xmax] on a 0–1000 grid; anything else means "no position". */
export function boxFromGrid(raw: unknown): Box | null {
  if (!Array.isArray(raw) || raw.length !== 4) return null;
  const [ymin, xmin, ymax, xmax] = raw.map((v) => (typeof v === "number" ? v / 1000 : NaN)) as [number, number, number, number];
  if (xmin === xmax && ymin === ymax) return null;
  return tidy(xmin, ymin, xmax, ymax);
}

/** Reads a saved box defensively. */
export function parseBox(raw: unknown): Box | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const [x, y, w, h] = [o["x"], o["y"], o["w"], o["h"]].map((v) => (typeof v === "number" ? v : NaN)) as [number, number, number, number];
  if (!(w > 0) || !(h > 0)) return null;
  return tidy(x, y, x + w, y + h);
}

export type OverlayMark = {
  /** Number written on the banner and on the note; the same in the list and in the PDF. */
  n: number;
  /** Position of the annotation in the diagnosis. */
  index: number;
  severity: Severity;
  section: string;
  note: string;
  box: Box | null;
  /** Set on a post-it the teacher stuck by hand; absent on the AI's annotations. */
  author?: "professora";
  /** Row of the teacher's post-it. */
  id?: string;
};

const GRAVITY: Severity[] = ["critico", "atencao", "destaque"];

/**
 * Numbers the annotations the way a reader meets them: the ones with a position from the top of the
 * banner to the bottom, then the ones without a position, most serious first.
 */
export function overlayMarks(
  annotations: { severity: Severity; section: string; note: string; box?: Box | null }[],
): OverlayMark[] {
  const all = annotations.map((a, index) => ({ index, severity: a.severity, section: a.section, note: a.note, box: a.box ?? null }));
  const placed = all.filter((a) => a.box).sort((a, b) => a.box!.y - b.box!.y || a.box!.x - b.box!.x || a.index - b.index);
  const loose = all
    .filter((a) => !a.box)
    .sort((a, b) => GRAVITY.indexOf(a.severity) - GRAVITY.indexOf(b.severity) || a.index - b.index);
  return [...placed, ...loose].map((a, i) => ({ ...a, n: i + 1 }));
}

/**
 * Stacks the notes in the margin without overlap, each as close as possible to its mark.
 * `anchor` is the vertical centre of the mark (null = no mark). Returns the top of each note and
 * the height the margin needs (never less than `areaHeight`).
 */
export function placeNotes(items: { anchor: number | null; height: number }[], areaHeight: number, gap: number): { tops: number[]; height: number } {
  const tops: number[] = [];
  let floor = gap;
  for (const it of items) {
    const wanted = it.anchor === null ? floor : it.anchor - it.height / 2;
    const top = Math.max(wanted, floor);
    tops.push(top);
    floor = top + it.height + gap;
  }
  // Notes pushed past the bottom climb back up while there is room above them.
  let ceiling = areaHeight - gap;
  for (let i = items.length - 1; i >= 0; i--) {
    const h = items[i]!.height;
    if (tops[i]! + h > ceiling) tops[i] = ceiling - h;
    ceiling = tops[i]! - gap;
  }
  // No room: keep the stack from the top and let the margin grow.
  if ((tops[0] ?? gap) < gap) {
    let y = gap;
    items.forEach((it, i) => {
      tops[i] = y;
      y += it.height + gap;
    });
  }
  const last = items.length - 1;
  const end = last >= 0 ? tops[last]! + items[last]!.height + gap : 0;
  return { tops, height: Math.max(areaHeight, end) };
}

/* ---------------- post-its the teacher sticks by hand ---------------- */

export type PostIt = { id: string; x: number; y: number; note: string };
export const POST_IT_MAX = 400;
const PIN_W = 0.03;
const PIN_H = 0.02;

/** Where a click fell on the page, as fractions of its width and height. */
export function clickPoint(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }): { x: number; y: number } | null {
  if (!(rect.width > 0) || !(rect.height > 0)) return null;
  const r4 = (n: number) => Math.round(clamp01(n) * 10000) / 10000;
  return { x: r4((clientX - rect.left) / rect.width), y: r4((clientY - rect.top) / rect.height) };
}

/** The teacher's post-its as marks, numbered after the `taken` AI annotations, top of the banner first. */
export function postItMarks(postIts: PostIt[], taken: number): OverlayMark[] {
  return [...postIts]
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y) && p.note.trim() !== "")
    .sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id))
    .map((p, i) => ({
      n: taken + i + 1,
      index: -1 - i,
      severity: "atencao" as const,
      section: "",
      note: p.note.trim(),
      box: tidy(p.x - PIN_W / 2, p.y - PIN_H / 2, p.x + PIN_W / 2, p.y + PIN_H / 2),
      author: "professora" as const,
      id: p.id,
    }));
}

/** Every mark of one banner file: the AI's annotations first, then the teacher's post-its. One numbering for cards, overlay and PDF. */
export function allMarks(annotations: Parameters<typeof overlayMarks>[0], postIts: PostIt[]): OverlayMark[] {
  const ai = overlayMarks(annotations);
  return [...ai, ...postItMarks(postIts, ai.length)];
}
