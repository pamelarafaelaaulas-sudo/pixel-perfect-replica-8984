import { describe, expect, it } from "vitest";
import { allMarks, boxFromGrid, clickPoint, overlayMarks, parseBox, placeNotes } from "./banner-overlay";

describe("banner overlay boxes", () => {
  it("reads the AI grid [ymin, xmin, ymax, xmax] of 0–1000 as fractions of the page", () => {
    expect(boxFromGrid([100, 200, 300, 600])).toEqual({ x: 0.2, y: 0.1, w: 0.4, h: 0.2 });
  });

  it("treats a missing, empty or whole-page box as no position", () => {
    expect(boxFromGrid([])).toBeNull();
    expect(boxFromGrid([0, 0, 0, 0])).toBeNull();
    expect(boxFromGrid([0, 0, 1000, 1000])).toBeNull();
    expect(boxFromGrid("x")).toBeNull();
    expect(parseBox(null)).toBeNull();
    expect(parseBox({ x: 0.1, y: 0.1, w: 0, h: 0.2 })).toBeNull();
  });

  it("keeps a box inside the page", () => {
    const b = boxFromGrid([900, 900, 1400, 1300])!;
    expect(b.x + b.w).toBeLessThanOrEqual(1);
    expect(b.y + b.h).toBeLessThanOrEqual(1);
  });
});

describe("overlay numbering", () => {
  it("numbers placed notes from top to bottom, then the unplaced ones by gravity", () => {
    const marks = overlayMarks([
      { severity: "destaque", section: "Geral", note: "sem lugar, destaque" },
      { severity: "atencao", section: "Conclusão", note: "embaixo", box: { x: 0.1, y: 0.8, w: 0.2, h: 0.1 } },
      { severity: "critico", section: "Geral", note: "sem lugar, crítico" },
      { severity: "critico", section: "Cabeçalho", note: "em cima", box: { x: 0.1, y: 0.05, w: 0.2, h: 0.1 } },
    ]);
    expect(marks.map((m) => [m.n, m.note])).toEqual([
      [1, "em cima"],
      [2, "embaixo"],
      [3, "sem lugar, crítico"],
      [4, "sem lugar, destaque"],
    ]);
    expect(marks.map((m) => m.index)).toEqual([3, 1, 2, 0]);
  });
});

describe("margin notes", () => {
  it("puts each note beside its mark when there is room", () => {
    const { tops, height } = placeNotes([{ anchor: 200, height: 100 }, { anchor: 700, height: 100 }], 1000, 10);
    expect(tops).toEqual([150, 650]);
    expect(height).toBe(1000);
  });

  it("never overlaps two notes that point to the same place", () => {
    const items = [{ anchor: 500, height: 200 }, { anchor: 500, height: 200 }, { anchor: 520, height: 200 }];
    const { tops } = placeNotes(items, 1000, 10);
    for (let i = 1; i < tops.length; i++) expect(tops[i]!).toBeGreaterThanOrEqual(tops[i - 1]! + items[i - 1]!.height + 10);
    expect(tops[2]! + 200).toBeLessThanOrEqual(990);
  });

  it("grows the margin when the notes do not fit beside the banner", () => {
    const items = Array.from({ length: 6 }, () => ({ anchor: null, height: 300 }));
    const { tops, height } = placeNotes(items, 1000, 10);
    expect(tops[0]).toBe(10);
    expect(height).toBe(10 + 6 * 310);
  });
});

describe("teacher post-its", () => {
  it("numbers the post-its after the AI annotations, top of the banner first", () => {
    const marks = allMarks(
      [{ severity: "critico", section: "Título", note: "Trocar o título" }],
      [
        { id: "b", x: 0.5, y: 0.8, note: "Aumentar a fonte" },
        { id: "a", x: 0.2, y: 0.1, note: " Trocar o gráfico " },
      ],
    );
    expect(marks.map((m) => [m.n, m.note, m.author ?? null])).toEqual([
      [1, "Trocar o título", null],
      [2, "Trocar o gráfico", "professora"],
      [3, "Aumentar a fonte", "professora"],
    ]);
    expect(marks[1]?.box).not.toBeNull();
  });

  it("turns a click into a position inside the page", () => {
    expect(clickPoint(150, 260, { left: 100, top: 60, width: 200, height: 400 })).toEqual({ x: 0.25, y: 0.5 });
    expect(clickPoint(900, 0, { left: 100, top: 60, width: 200, height: 400 })).toEqual({ x: 1, y: 0 });
    expect(clickPoint(10, 10, { left: 0, top: 0, width: 0, height: 0 })).toBeNull();
  });
});
