import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardCheck, Send } from "lucide-react";
import { toast } from "sonner";
import { ACTIVITY_COINS } from "@/lib/reward-rules";
import { supabase } from "@/integrations/supabase/client";
import { checkinsQuery, monitorActivitiesQuery } from "@/lib/monitor-queries";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fmtDateTime } from "@/lib/format";
import { checkinProblems } from "@/lib/checkin";
import { MonitorMedia } from "./monitor-media";

export function CheckinForm({ groupId, idPrefix = "checkin", onDone }: { groupId: string; idPrefix?: string; onDone?: () => void }) {
  const qc = useQueryClient();
  const [progress, setProgress] = useState("");
  const [blocker, setBlocker] = useState("");
  const [nextStep, setNextStep] = useState("");
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc("submit_group_checkin", { _group_id: groupId, _progress: progress, _blocker: blocker, _next_step: nextStep });
      if (error) throw error;
    },
    onSuccess: async () => { toast.success(`Check-in semanal registrado · +${ACTIVITY_COINS.checkin} FlowCoins para cada integrante`); void qc.invalidateQueries({ queryKey: ["rewards"] }); setProgress(""); setBlocker(""); setNextStep(""); await qc.invalidateQueries({ queryKey: ["checkins", groupId] }); onDone?.(); },
    onError: (e: Error) => {
      const duplicate = e.message.includes("duplicate");
      toast.error(duplicate ? "A equipe já registrou o check-in desta semana." : e.message);
      if (duplicate) { void qc.invalidateQueries({ queryKey: ["checkins", groupId] }); onDone?.(); }
    },
  });
  const problems = checkinProblems(progress, nextStep);
  const blocked = Boolean(problems.progress ?? problems.nextStep);
  return <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (!blocked) send.mutate(); }}>
    <Label htmlFor={`${idPrefix}-progress`}>O que a equipe fez nesta semana?</Label>
    <Textarea id={`${idPrefix}-progress`} value={progress} maxLength={4000} onChange={(e) => setProgress(e.target.value)} required placeholder="Ex.: Lemos dois artigos e escrevemos o fichamento." aria-describedby={`${idPrefix}-progress-hint`} />
    <p id={`${idPrefix}-progress-hint`} role={progress.trim() && problems.progress ? "alert" : undefined} className={progress.trim() && problems.progress ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{problems.progress ?? "Descrição aceita."}</p>
    <Label htmlFor={`${idPrefix}-blocker`}>Dificuldades / dúvidas (opcional)</Label>
    <Textarea id={`${idPrefix}-blocker`} value={blocker} maxLength={4000} onChange={(e) => setBlocker(e.target.value)} />
    <Label htmlFor={`${idPrefix}-next`}>Próximo passo</Label>
    <Textarea id={`${idPrefix}-next`} value={nextStep} maxLength={4000} onChange={(e) => setNextStep(e.target.value)} required placeholder="Ex.: Terminar a metodologia até sexta." aria-describedby={`${idPrefix}-next-hint`} />
    <p id={`${idPrefix}-next-hint`} role={nextStep.trim() && problems.nextStep ? "alert" : undefined} className={nextStep.trim() && problems.nextStep ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{problems.nextStep ?? "Próximo passo aceito."}</p>
    <Button disabled={send.isPending || blocked}><Send /> Registrar check-in</Button>
  </form>;
}

export function GroupCheckin({ groupId, editable = false, onDone }: { groupId: string; editable?: boolean; onDone?: () => void }) {
  const checkins = useQuery(checkinsQuery(groupId));
  const activities = useQuery(monitorActivitiesQuery(groupId));
  return <div className="space-y-5">
    {editable && <CheckinForm groupId={groupId} {...(onDone ? { onDone } : {})} />}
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