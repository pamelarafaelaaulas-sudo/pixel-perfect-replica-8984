import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { checkinsQuery, monitorActivitiesQuery } from "@/lib/monitor-queries";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fmtDateTime } from "@/lib/format";
import { MonitorMedia } from "./monitor-media";

export function GroupCheckin({ groupId, editable = false }: { groupId: string; editable?: boolean }) {
  const qc = useQueryClient();
  const checkins = useQuery(checkinsQuery(groupId));
  const activities = useQuery(monitorActivitiesQuery(groupId));
  const [progress, setProgress] = useState("");
  const [blocker, setBlocker] = useState("");
  const [nextStep, setNextStep] = useState("");
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("submit_group_checkin", { _group_id: groupId, _progress: progress, _blocker: blocker, _next_step: nextStep });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Check-in semanal registrado"); setProgress(""); setBlocker(""); setNextStep(""); void qc.invalidateQueries({ queryKey: ["checkins", groupId] }); },
    onError: (e: Error) => toast.error(e.message.includes("duplicate") ? "A equipe já registrou o check-in desta semana." : e.message),
  });
  return <div className="space-y-5">
    {editable && <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
      <Label htmlFor="checkin-progress">O que a equipe fez nesta semana?</Label>
      <Textarea id="checkin-progress" value={progress} maxLength={4000} onChange={(e) => setProgress(e.target.value)} required />
      <Label htmlFor="checkin-blocker">Dificuldades / dúvidas</Label>
      <Textarea id="checkin-blocker" value={blocker} maxLength={4000} onChange={(e) => setBlocker(e.target.value)} />
      <Label htmlFor="checkin-next">Próximo passo</Label>
      <Textarea id="checkin-next" value={nextStep} maxLength={4000} onChange={(e) => setNextStep(e.target.value)} />
      <Button disabled={send.isPending || !progress.trim()}><Send /> Registrar check-in</Button>
    </form>}
    {checkins.error && <p className="text-destructive">Não foi possível carregar os check-ins.</p>}
    {(checkins.data ?? []).map((c) => <article key={c.id} className="space-y-2 border-b border-border pb-4 text-sm">
      <p className="flex items-center gap-2 font-medium"><ClipboardCheck className="size-4 text-success" /> Semana de {c.week_start.split("-").reverse().join("/")}</p>
      <p className="whitespace-pre-wrap break-words">{c.progress}</p>
      {c.blocker && <p className="whitespace-pre-wrap break-words text-muted-foreground">Dificuldades: {c.blocker}</p>}
      {c.next_step && <p className="whitespace-pre-wrap break-words">Próximo passo: {c.next_step}</p>}
    </article>)}
    {checkins.data?.length === 0 && <p className="text-sm text-muted-foreground">Nenhum check-in registrado.</p>}
    {editable && <div className="space-y-4">
      <h3 className="font-semibold">Recados e registros da monitoria</h3>
      {(activities.data ?? []).map((a) => <article key={a.id} className="space-y-2 border-b border-border pb-3 text-sm">
        <p className="text-muted-foreground">{fmtDateTime(a.created_at)}</p>
        <p className="whitespace-pre-wrap break-words">{a.notes}</p>
        {a.photo_path && <MonitorMedia path={a.photo_path} />}
        {a.audio_path && <MonitorMedia path={a.audio_path} audio />}
      </article>)}
      {activities.data?.length === 0 && <p className="text-sm text-muted-foreground">Nenhum recado ainda.</p>}
    </div>}
  </div>;
}