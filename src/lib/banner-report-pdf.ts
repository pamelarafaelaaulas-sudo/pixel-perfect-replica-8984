import type { PDFFont, PDFPage } from "pdf-lib";
import { pdfSafe, type BannerReport } from "./banner-report";

/**
 * Draws the feedback PDF in the browser: page 1 is the banner with the correction marks,
 * the next pages are the report. Import lazily (pdf-lib is loaded only when a PDF is asked for).
 */
const A4: [number, number] = [595.28, 841.89];
const M = 46;
const WIDTH = A4[0] - M * 2;

export async function buildBannerReportPdf(report: BannerReport, cover: Blob | null, footer: string): Promise<Blob> {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(pdfSafe(`${report.title} — ${report.subtitle}`));
  doc.setCreator("FECITI Flow");
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.Courier);

  const ink = rgb(0.12, 0.13, 0.18);
  const soft = rgb(0.4, 0.42, 0.48);
  const brand = rgb(0.42, 0.2, 0.68);
  const ok = rgb(0.12, 0.6, 0.33);
  const bad = rgb(0.85, 0.18, 0.13);
  const paper = rgb(0.955, 0.945, 0.975);

  let page: PDFPage = doc.addPage(A4);
  let y = A4[1] - M;
  const newPage = () => {
    page = doc.addPage(A4);
    y = A4[1] - M;
  };
  const need = (h: number) => {
    if (y - h < M + 18) newPage();
  };

  const wrap = (text: string, font: PDFFont, size: number, max: number): string[] => {
    const out: string[] = [];
    for (const para of pdfSafe(text).split("\n")) {
      let line = "";
      for (let word of para.split(" ")) {
        // A "word" wider than the line (a long link) is cut so it never leaves the page.
        while (font.widthOfTextAtSize(word, size) > max) {
          let cut = word.length - 1;
          while (cut > 1 && font.widthOfTextAtSize(word.slice(0, cut), size) > max) cut--;
          if (line) out.push(line);
          out.push(word.slice(0, cut));
          line = "";
          word = word.slice(cut);
        }
        const next = line ? `${line} ${word}` : word;
        if (line && font.widthOfTextAtSize(next, size) > max) {
          out.push(line);
          line = word;
        } else line = next;
      }
      out.push(line);
    }
    return out;
  };

  const write = (text: string, o: { font?: PDFFont; size?: number; x?: number; width?: number; color?: ReturnType<typeof rgb>; after?: number } = {}) => {
    const font = o.font ?? regular;
    const size = o.size ?? 10.5;
    const x = o.x ?? M;
    const lead = size * 1.38;
    for (const line of wrap(text, font, size, o.width ?? WIDTH - (x - M))) {
      need(lead);
      y -= lead;
      if (line) page.drawText(line, { x, y: y + size * 0.28, size, font, color: o.color ?? ink });
    }
    y -= o.after ?? 4;
  };

  /* ---- page 1: banner with the marks ---- */
  write(report.title, { font: bold, size: 17, color: brand, after: 0 });
  write(report.subtitle, { font: bold, size: 12, after: 0 });
  write(report.meta.join("  ·  "), { size: 9, color: soft, after: 8 });
  if (cover) {
    const image = await doc.embedJpg(new Uint8Array(await cover.arrayBuffer()));
    const caption = 30;
    const room = y - M - caption;
    const scale = Math.min(WIDTH / image.width, room / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    page.drawImage(image, { x: M + (WIDTH - w) / 2, y: y - h, width: w, height: h });
    y -= h + 6;
    write(
      "Marcações: vermelho = corrigir antes de imprimir · amarelo = atenção · verde = destaque. Os números são os mesmos da lista “Anotações no banner”.",
      { size: 8.5, color: soft },
    );
  } else {
    write("Não foi possível abrir o arquivo do banner para desenhar as marcações. O relatório completo segue abaixo.", { color: soft });
  }

  /* ---- report ---- */
  newPage();
  for (const section of report.sections) {
    need(46);
    y -= 8;
    write(section.title, { font: bold, size: 13, color: brand, after: 2 });
    page.drawLine({ start: { x: M, y }, end: { x: M + WIDTH, y }, thickness: 0.8, color: brand, opacity: 0.35 });
    y -= 6;
    for (const b of section.blocks) {
      if (b.kind === "text") write(b.text);
      else if (b.kind === "list") {
        for (const item of b.items) {
          need(15);
          page.drawCircle({ x: M + 5, y: y - 9, size: 1.6, color: brand });
          write(item, { x: M + 14, after: 2 });
        }
        y -= 3;
      } else if (b.kind === "check") {
        need(15);
        page.drawCircle({ x: M + 5, y: y - 9, size: 3.4, color: b.ok ? ok : bad });
        write(`${b.ok ? "OK" : "Corrigir"}: ${b.text}`, { x: M + 14, after: 2 });
      } else if (b.kind === "qa") {
        write(b.question, { font: bold, after: 1 });
        write(`Como responder: ${b.answer}`, { x: M + 10, color: soft, after: 7 });
      } else if (b.kind === "code") {
        const size = 8.5;
        const lines = wrap(b.text, mono, size, WIDTH - 16);
        const h = lines.length * size * 1.4 + 12;
        need(h);
        page.drawRectangle({ x: M, y: y - h, width: WIDTH, height: h, color: paper });
        let ty = y - 6 - size;
        for (const line of lines) {
          page.drawText(line, { x: M + 8, y: ty, size, font: mono, color: ink });
          ty -= size * 1.4;
        }
        y -= h + 8;
      } else {
        const boxW = 300;
        const x = M + (WIDTH - boxW) / 2;
        b.steps.forEach((step, n) => {
          const lines = wrap(`${n + 1}. ${step}`, regular, 10, boxW - 20);
          const h = lines.length * 13.5 + 12;
          need(h + 18);
          page.drawRectangle({ x, y: y - h, width: boxW, height: h, color: paper, borderColor: brand, borderWidth: 0.9 });
          let ty = y - 6 - 10;
          for (const line of lines) {
            const lw = regular.widthOfTextAtSize(line, 10);
            page.drawText(line, { x: x + (boxW - lw) / 2, y: ty, size: 10, font: regular, color: ink });
            ty -= 13.5;
          }
          y -= h;
          if (n < b.steps.length - 1) {
            const cx = x + boxW / 2;
            page.drawLine({ start: { x: cx, y }, end: { x: cx, y: y - 14 }, thickness: 1, color: brand });
            page.drawLine({ start: { x: cx - 4, y: y - 9 }, end: { x: cx, y: y - 14 }, thickness: 1, color: brand });
            page.drawLine({ start: { x: cx + 4, y: y - 9 }, end: { x: cx, y: y - 14 }, thickness: 1, color: brand });
            y -= 16;
          }
        });
        y -= 10;
      }
    }
  }

  const pages = doc.getPages();
  const foot = pdfSafe(footer);
  pages.forEach((p, n) => {
    p.drawText(foot, { x: M, y: 24, size: 8, font: regular, color: soft });
    const label = `${n + 1} / ${pages.length}`;
    p.drawText(label, { x: A4[0] - M - regular.widthOfTextAtSize(label, 8), y: 24, size: 8, font: regular, color: soft });
  });

  const bytes = await doc.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
