import { supabase } from "@/integrations/supabase/client";

const BUCKET = "banners";

/** Reads one banner file from the private bucket (RLS decides who may). */
export async function fetchBannerBlob(path: string): Promise<Blob> {
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  if (error || !data) throw new Error("Não foi possível abrir o arquivo do banner.");
  return data;
}

/** Saves a file already in memory; call it straight from the click. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Downloads one banner under the print-shop name. */
export async function downloadBannerAs(path: string, filename: string) {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60, { download: filename });
  if (error || !data) throw new Error("Não foi possível baixar o arquivo do banner.");
  window.location.assign(data.signedUrl);
}

/** One ZIP with every given banner, each under its print-shop name. */
export async function zipBanners(files: { path: string; name: string }[]): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const f of files) zip.file(f.name, await fetchBannerBlob(f.path));
  return zip.generateAsync({ type: "blob", compression: "STORE" });
}
