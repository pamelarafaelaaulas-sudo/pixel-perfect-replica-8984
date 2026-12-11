import { SEVERITY_LABEL, type Severity } from "./banner-review";
import { placeNotes, type OverlayMark } from "./banner-overlay";

/**
 * Browser-only drawing of the banner: PDF pages as images, and the teacher-style correction marks
 * (boxes, highlights and handwritten sticky notes) over page 1. Import it lazily from components.
 */

const TARGET_WIDTH = 2200;

/** PDF pages (or the image itself) as object URLs, so the banner zooms the same way on every device. */
export async function bannerPageUrls(blob: Blob, path: string, maxPages: number): Promise<string[]> {
  const isPdf = blob.type === "application/pdf" || /\.pdf$/i.test(path);
  if (!isPdf) return [URL.createObjectURL(blob)];
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const pdf = await pdfjs.getDocument({ data: await blob.arrayBuffer() }).promise;
  const urls: string[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, maxPages); n++) {
    const page = await pdf.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(4, TARGET_WIDTH / base.width) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport }).promise;
    const jpg = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    if (jpg) urls.push(URL.createObjectURL(jpg));
  }
  return urls;
}

export async function loadImage(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

/* ---------------- correction marks ---------------- */

const PAGE_W = 1500;
const MARGIN_W = 680;
const NOTE_X = PAGE_W + 70;
const NOTE_W = MARGIN_W - 70 - 28;
const NOTE_PAD = 18;
const GAP = 22;
const HAND = '"Caveat", "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';
const HEAD_SIZE = 30;
const TEXT_SIZE = 30;
const LINE = 34;

const INK: Record<Severity, { stroke: string; wash: string; paper: string }> = {
  critico: { stroke: "#d92d20", wash: "rgba(217,45,32,0.08)", paper: "#ffd9d4" },
  atencao: { stroke: "#d99a00", wash: "rgba(255,221,51,0.38)", paper: "#fff3a6" },
  destaque: { stroke: "#1f9d55", wash: "rgba(74,222,128,0.30)", paper: "#d6f5d2" },
};

const TEACHER_INK = { stroke: "#6d28d9", wash: "rgba(255,221,51,0.55)", paper: "#fff3a6" };
const inkOf = (m: OverlayMark) => (m.author ? TEACHER_INK : INK[m.severity]);

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Page 1 with the marks drawn over it and the numbered notes in a paper margin on the right. */
export async function drawBannerOverlay(img: HTMLImageElement, marks: OverlayMark[]): Promise<HTMLCanvasElement> {
  try {
    await Promise.all([document.fonts.load(`700 ${HEAD_SIZE}px Caveat`), document.fonts.load(`500 ${TEXT_SIZE}px Caveat`)]);
  } catch {
    /* the fallback handwriting fonts are used */
  }
  const pageH = Math.round((img.naturalHeight / img.naturalWidth) * PAGE_W);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;

  const textW = NOTE_W - NOTE_PAD * 2;
  const notes = marks.map((m) => {
    ctx.font = `700 ${HEAD_SIZE}px ${HAND}`;
    const head = wrap(ctx, `${m.n}. ${m.author ? "Professora" : SEVERITY_LABEL[m.severity]}${m.section ? ` · ${m.section}` : ""}`, textW);
    ctx.font = `500 ${TEXT_SIZE}px ${HAND}`;
    const body = wrap(ctx, m.note, textW);
    return { mark: m, head, body, height: NOTE_PAD * 2 + (head.length + body.length) * LINE };
  });
  const placed = placeNotes(
    notes.map((n) => ({ anchor: n.mark.box ? (n.mark.box.y + n.mark.box.h / 2) * pageH : null, height: n.height })),
    pageH,
    GAP,
  );

  canvas.width = PAGE_W + MARGIN_W;
  canvas.height = Math.ceil(placed.height);
  ctx.fillStyle = "#fbf8ef";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, PAGE_W, pageH);
  ctx.drawImage(img, 0, 0, PAGE_W, pageH);
  ctx.strokeStyle = "#d6d0c2";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, PAGE_W - 2, pageH - 2);

  const rectOf = (m: OverlayMark) => ({ x: m.box!.x * PAGE_W, y: m.box!.y * pageH, w: m.box!.w * PAGE_W, h: m.box!.h * pageH });

  // Marks over the banner.
  for (const m of marks) {
    if (!m.box) continue;
    const r = rectOf(m);
    const ink = inkOf(m);
    ctx.fillStyle = ink.wash;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = ink.stroke;
    ctx.lineJoin = "round";
    if (m.severity === "critico") {
      // Two passes slightly apart read as a pen stroke.
      ctx.lineWidth = 6;
      ctx.strokeRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8);
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x - 9, r.y - 1, r.w + 15, r.h + 6);
    } else {
      ctx.lineWidth = 3;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
  }

  // Arrows from each note to its mark, under the notes.
  notes.forEach((n, i) => {
    if (!n.mark.box) return;
    const r = rectOf(n.mark);
    const ink = inkOf(n.mark);
    const from = { x: NOTE_X, y: placed.tops[i]! + n.height / 2 };
    const to = { x: Math.min(PAGE_W - 6, r.x + r.w + 8), y: r.y + r.h / 2 };
    const bend = { x: (from.x + to.x) / 2, y: to.y + (from.y - to.y) * 0.15 - 18 };
    ctx.strokeStyle = ink.stroke;
    ctx.fillStyle = ink.stroke;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo(bend.x, bend.y, to.x, to.y);
    ctx.stroke();
    const angle = Math.atan2(to.y - bend.y, to.x - bend.x);
    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - 20 * Math.cos(angle - 0.42), to.y - 20 * Math.sin(angle - 0.42));
    ctx.lineTo(to.x - 20 * Math.cos(angle + 0.42), to.y - 20 * Math.sin(angle + 0.42));
    ctx.closePath();
    ctx.fill();
  });

  // Number tags on the marks, above the arrows.
  for (const m of marks) {
    if (!m.box) continue;
    const r = rectOf(m);
    const cx = Math.max(24, Math.min(PAGE_W - 24, r.x));
    const cy = Math.max(24, r.y);
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.fillStyle = inkOf(m).stroke;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 24px Arial, Helvetica, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(m.n), cx, cy + 1);
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Sticky notes.
  notes.forEach((n, i) => {
    const top = placed.tops[i]!;
    const ink = inkOf(n.mark);
    ctx.save();
    ctx.translate(NOTE_X + NOTE_W / 2, top + n.height / 2);
    ctx.rotate(((n.mark.n % 3) - 1) * 0.011);
    ctx.translate(-NOTE_W / 2, -n.height / 2);
    ctx.shadowColor = "rgba(60,40,10,0.28)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = ink.paper;
    ctx.fillRect(0, 0, NOTE_W, n.height);
    ctx.shadowColor = "transparent";
    ctx.fillStyle = ink.stroke;
    ctx.fillRect(0, 0, 8, n.height);
    let y = NOTE_PAD + LINE - 8;
    ctx.fillStyle = "#3b1f1b";
    ctx.font = `700 ${HEAD_SIZE}px ${HAND}`;
    for (const l of n.head) {
      ctx.fillText(l, NOTE_PAD + 6, y);
      y += LINE;
    }
    ctx.fillStyle = "#1f2430";
    ctx.font = `500 ${TEXT_SIZE}px ${HAND}`;
    for (const l of n.body) {
      ctx.fillText(l, NOTE_PAD + 6, y);
      y += LINE;
    }
    ctx.restore();
  });

  return canvas;
}

export function canvasJpeg(canvas: HTMLCanvasElement, quality = 0.88): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Não foi possível gerar a imagem do banner."))), "image/jpeg", quality),
  );
}

/** Page 1 of a banner file with the marks, as a JPEG (cover of the feedback PDF). */
export async function annotatedBannerJpeg(blob: Blob, path: string, marks: OverlayMark[]): Promise<Blob> {
  const [first] = await bannerPageUrls(blob, path, 1);
  if (!first) throw new Error("Não foi possível abrir o banner.");
  try {
    return await canvasJpeg(await drawBannerOverlay(await loadImage(first), marks));
  } finally {
    URL.revokeObjectURL(first);
  }
}
