import { useEffect, useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { downloadBlob, fetchBannerBlob } from "@/lib/banner-files";
import { allMarks } from "@/lib/banner-overlay";
import { bannerReport, reportFileName, type BannerReportInput } from "@/lib/banner-report";

/**
 * "Devolutiva em PDF": page 1 is the banner with the correction marks, then the full report.
 * The file is built first and saved by a second click, because phones refuse a download that
 * starts long after the tap.
 */
export function BannerReportButton({ input, path }: { input: BannerReportInput; /** File the diagnosis read. */ path: string | null }) {
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<Blob | null>(null);
  const name = reportFileName(input.groupName, input.code, input.version);
  // Any change in what the PDF shows makes the built file stale.
  const signature = JSON.stringify([input, path]);
  useEffect(() => setReady(null), [signature]);

  async function build() {
    setBusy(true);
    try {
      let cover: Blob | null = null;
      if (path) {
        try {
          const { annotatedBannerJpeg } = await import("@/lib/banner-render");
          cover = await annotatedBannerJpeg(await fetchBannerBlob(path), path, allMarks(input.feedback.annotations, input.postIts ?? []));
        } catch (e) {
          console.warn("Banner cover failed", e);
        }
      }
      const { buildBannerReportPdf } = await import("@/lib/banner-report-pdf");
      const footer = `FECITI Flow · Devolutiva do banner · ${[input.groupName, input.code].filter(Boolean).join(" · ")}`;
      setReady(await buildBannerReportPdf(bannerReport(input), cover, footer));
      toast.success("PDF pronto. Toque em Baixar.");
    } catch (e) {
      console.error("Banner report failed", e);
      toast.error("Não foi possível montar o PDF agora. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return ready ? (
    <Button type="button" size="sm" onClick={() => downloadBlob(ready, name)}>
      <Download /> Baixar PDF da devolutiva
    </Button>
  ) : (
    <Button type="button" variant="outline" size="sm" onClick={build} disabled={busy}>
      {busy ? <Loader2 className="animate-spin" /> : <FileText />} {busy ? "Montando o PDF…" : "Gerar PDF da devolutiva"}
    </Button>
  );
}
