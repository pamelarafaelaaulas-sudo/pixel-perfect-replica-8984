import { useEffect, useState } from "react";
import { Loader2, Minus, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchBannerBlob } from "@/lib/banner-files";
import { cn } from "@/lib/utils";

const MAX_PAGES = 3;
const TARGET_WIDTH = 2200;
const ZOOMS = [50, 75, 100, 150, 200, 300, 400] as const;

/** PDF pages drawn as images, so the banner zooms the same way on every device. */
async function pdfToImages(blob: Blob): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist");
  const { default: workerUrl } = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const pdf = await pdfjs.getDocument({ data: await blob.arrayBuffer() }).promise;
  const urls: string[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, MAX_PAGES); n++) {
    const page = await pdf.getPage(n);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: Math.min(4, TARGET_WIDTH / base.width) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport }).promise;
    const png = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    if (png) urls.push(URL.createObjectURL(png));
  }
  return urls;
}

/** The group's banner file shown inside the page, with zoom, next to the correction. */
export function BannerViewer({ path, fileName, className }: { path: string; fileName: string | null; className?: string }) {
  const [pages, setPages] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState<number>(100);

  useEffect(() => {
    let alive = true;
    let made: string[] = [];
    setPages(null);
    setFailed(false);
    (async () => {
      const blob = await fetchBannerBlob(path);
      const isPdf = blob.type === "application/pdf" || /\.pdf$/i.test(path);
      made = isPdf ? await pdfToImages(blob) : [URL.createObjectURL(blob)];
      if (alive) setPages(made);
      else made.forEach((u) => URL.revokeObjectURL(u));
    })().catch((e) => {
      console.warn("Banner preview failed", e);
      if (alive) setFailed(true);
    });
    return () => {
      alive = false;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [path]);

  const step = (dir: 1 | -1) => {
    const i = ZOOMS.findIndex((z) => z >= zoom);
    const next = ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, (i === -1 ? ZOOMS.length - 1 : i) + dir))];
    if (next) setZoom(next);
  };

  return (
    <div className={cn("flex min-h-0 flex-col bg-muted", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
        <p className="min-w-0 truncate text-sm text-muted-foreground">{fileName ?? "Banner do grupo"}</p>
        <div className="flex shrink-0 items-center gap-1">
          <Button type="button" variant="outline" size="icon" aria-label="Diminuir zoom" onClick={() => step(-1)} disabled={zoom <= ZOOMS[0]}>
            <Minus />
          </Button>
          <span className="w-12 text-center font-mono text-xs" aria-live="polite">
            {zoom}%
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Aumentar zoom"
            onClick={() => step(1)}
            disabled={zoom >= ZOOMS[ZOOMS.length - 1]!}
          >
            <Plus />
          </Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Ajustar à largura" onClick={() => setZoom(100)}>
            <RotateCcw />
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-3">
        {failed ? (
          <p className="p-6 text-center text-sm text-muted-foreground">
            Não foi possível mostrar o banner aqui. Use o botão da versão atual para abrir o arquivo.
          </p>
        ) : pages === null ? (
          <p className="flex items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Abrindo o banner…
          </p>
        ) : (
          <div className="space-y-3" style={{ width: `${zoom}%` }}>
            {pages.map((src, i) => (
              <img
                key={src}
                src={src}
                alt={`Banner do grupo, página ${i + 1}`}
                className="block w-full rounded-sm border border-border bg-white shadow-sm"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
