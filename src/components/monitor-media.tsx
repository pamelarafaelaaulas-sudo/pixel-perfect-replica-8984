import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function MonitorMedia({ path, audio = false, diaryPhoto = false }: { path: string; audio?: boolean; diaryPhoto?: boolean }) {
  const bucket = diaryPhoto ? "diary-photos" : "monitor-media";
  const result = useQuery({
    queryKey: ["monitor-media", bucket, path], staleTime: 5 * 60000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
  if (result.error) return <p className="text-sm text-destructive">Anexo indisponível.</p>;
  if (!result.data) return <p className="text-sm text-muted-foreground">Carregando anexo…</p>;
  return audio ? <audio controls preload="metadata" src={result.data} className="w-full" aria-label="Áudio do registro" /> :
    <a href={result.data} target="_blank" rel="noreferrer"><img src={result.data} alt="Foto do registro da equipe" className="max-h-80 w-full rounded-md object-contain" /></a>;
}