import { useEffect, useState } from "react";
import { Highlighter, Loader2, Minus, Plus, RotateCcw, StickyNote } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { fetchBannerBlob } from "@/lib/banner-files";
import { POST_IT_MAX, clickPoint, type OverlayMark } from "@/lib/banner-overlay";
import { cn } from "@/lib/utils";

const MAX_PAGES = 3;
const ZOOMS = [50, 75, 100, 150, 200, 300, 400] as const;

/** The group's banner file shown inside the page, with zoom, next to the correction. */
export function BannerViewer({
  path,
  fileName,
  className,
  marks,
  onAddPostIt,
}: {
  path: string;
  fileName: string | null;
  className?: string;
  /** Correction marks of the diagnosis of this same file, drawn over page 1. */
  marks?: OverlayMark[] | undefined;
  /** Teacher only: lets her click a point of page 1 and stick a note of her own there. */
  onAddPostIt?: ((p: { x: number; y: number; note: string }) => Promise<unknown>) | undefined;
}) {
  const [placing, setPlacing] = useState(false);
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const stopPlacing = () => {
    setPlacing(false);
    setSpot(null);
    setText("");
  };
  async function stick() {
    if (!spot || !onAddPostIt || text.trim() === "") return;
    setSaving(true);
    try {
      await onAddPostIt({ ...spot, note: text.trim() });
      stopPlacing();
    } catch {
      /* the caller already showed the error; the text stays for another try */
    } finally {
      setSaving(false);
    }
  }
  const [pages, setPages] = useState<string[] | null>(null);
  const [marked, setMarked] = useState<string | null>(null);
  const [showMarks, setShowMarks] = useState(true);
  const hasMarks = !!marks && marks.length > 0;
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState<number>(100);

  useEffect(() => {
    let alive = true;
    let made: string[] = [];
    setPages(null);
    setFailed(false);
    (async () => {
      const blob = await fetchBannerBlob(path);
      const { bannerPageUrls } = await import("@/lib/banner-render");
      made = await bannerPageUrls(blob, path, MAX_PAGES);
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

  const first = pages?.[0];
  useEffect(() => {
    if (!first || !marks || marks.length === 0 || !showMarks || placing) {
      setMarked(null);
      return;
    }
    let alive = true;
    let url: string | null = null;
    (async () => {
      const { canvasJpeg, drawBannerOverlay, loadImage } = await import("@/lib/banner-render");
      const blob = await canvasJpeg(await drawBannerOverlay(await loadImage(first), marks), 0.9);
      url = URL.createObjectURL(blob);
      if (alive) setMarked(url);
      else URL.revokeObjectURL(url);
    })().catch((e) => console.warn("Banner marks failed", e));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [first, marks, showMarks, placing]);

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
          {onAddPostIt && (
            <Button
              type="button"
              variant={placing ? "secondary" : "outline"}
              size="sm"
              aria-pressed={placing}
              disabled={pages === null || failed}
              onClick={() => (placing ? stopPlacing() : setPlacing(true))}
            >
              <StickyNote /> Post-it
            </Button>
          )}
          {hasMarks && (
            <Button
              type="button"
              variant={showMarks ? "secondary" : "outline"}
              size="sm"
              aria-pressed={showMarks}
              onClick={() => setShowMarks(!showMarks)}
            >
              <Highlighter /> Marcações
            </Button>
          )}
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
      {placing && (
        <div className="space-y-2 border-b border-border bg-highlight/20 px-3 py-2 text-sm">
          {spot ? (
            <>
              <Textarea
                autoFocus
                rows={2}
                maxLength={POST_IT_MAX}
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label="Texto do post-it"
                placeholder="Escreva o que o grupo deve ver neste ponto do banner…"
                className="bg-card"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" onClick={stick} disabled={saving || text.trim() === ""}>
                  {saving ? <Loader2 className="animate-spin" /> : <StickyNote />} Colar post-it
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={stopPlacing} disabled={saving}>
                  Cancelar
                </Button>
                <span className="text-xs text-muted-foreground">Clique em outro ponto do banner para mudar o lugar.</span>
              </div>
            </>
          ) : (
            <p className="text-foreground">Clique no ponto do banner onde você quer colar o post-it.</p>
          )}
        </div>
      )}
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
              <div key={src} className="relative">
                <img
                  src={i === 0 && marked ? marked : src}
                  alt={i === 0 && marked ? "Banner do grupo com as marcações da correção" : `Banner do grupo, página ${i + 1}`}
                  className={cn("block w-full rounded-sm border border-border bg-white shadow-sm", placing && i === 0 && "cursor-crosshair")}
                  onClick={
                    placing && i === 0
                      ? (e) => {
                          const p = clickPoint(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
                          if (p) setSpot(p);
                        }
                      : undefined
                  }
                />
                {placing && i === 0 && spot && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow-md"
                    style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }}
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
