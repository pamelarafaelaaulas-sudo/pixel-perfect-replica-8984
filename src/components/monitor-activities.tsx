import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { MONITOR_ACTIVITY_KINDS, canScribe, mentorshipReward, type MonitorTeam, type MonitorActivityKind } from "@/lib/monitor-rules";
import { fmtDateTime } from "@/lib/format";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Checkbox } from "./ui/checkbox";
import { Badge } from "./ui/badge";
import { MonitorMedia } from "./monitor-media";

export type MonitorActivity = Database["public"]["Tables"]["monitor_activities"]["Row"];
export function MonitorActivityForm({ team, monitorId }: { team: MonitorTeam; monitorId: string }) {
  const qc = useQueryClient();
  const [kind, setKind] = useState<MonitorActivityKind>("mentoria");
  const [notes, setNotes] = useState("");
  const [questions, setQuestions] = useState("");
  const [abnt, setAbnt] = useState(false);
  const [files, setFiles] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [audio, setAudio] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  async function upload(file: File | null, type: "image" | "audio") {
    if (!file) return null;
    if (file.size > 10 * 1024 * 1024 || !file.type.startsWith(`${type}/`)) throw new Error("Escolha um anexo de até 10 MB no formato indicado.");
    const ext = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "") || "bin";
    const path = `${team.group_id}/${monitorId}/${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("monitor-media").upload(path, file);
    if (error) throw error;
    return path;
  }
  const save = useMutation({
    mutationFn: async () => {
      const photoPath = await upload(photo, "image");
      const audioPath = await upload(audio, "audio");
      const { error } = await supabase.rpc("record_monitor_activity", {
        _assignment_id: team.id, _kind: kind, _notes: notes, _questions: questions, _abnt: abnt, _files: files,
        ...(photoPath ? { _photo: photoPath } : {}), ...(audioPath ? { _audio: audioPath } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(kind === "lembrete" ? "Lembrete enviado à equipe" : "Atividade enviada para validação da professora");
      setNotes(""); setQuestions(""); setPhoto(null); setAudio(null); setAbnt(false); setFiles(false); setFileKey((k) => k + 1);
      void qc.invalidateQueries({ queryKey: ["monitor", "activities"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
    <div className="space-y-2"><Label htmlFor="activity-kind">Atividade</Label>
      <Select value={kind} onValueChange={(v) => { const option = MONITOR_ACTIVITY_KINDS.find((k) => k.value === v); if (option) setKind(option.value); }}>
        <SelectTrigger id="activity-kind"><SelectValue /></SelectTrigger>
        <SelectContent>{MONITOR_ACTIVITY_KINDS.filter((k) => k.value !== "escriba" || canScribe(team.elementary_year)).map((k) => <SelectItem value={k.value} key={k.value}>{k.label}</SelectItem>)}</SelectContent>
      </Select>
    </div>
    {kind === "arguicao" && <div className="space-y-2"><Label htmlFor="oral-questions">Perguntas feitas na arguição</Label><Textarea id="oral-questions" rows={4} maxLength={8000} value={questions} onChange={(e) => setQuestions(e.target.value)} required /></div>}
    <div className="space-y-2"><Label htmlFor="activity-notes">{kind === "lembrete" ? "Recado para a equipe" : kind === "revisao" ? "Parecer de revisão inicial" : "Registro da atividade e encaminhamentos"}</Label>
      <Textarea id="activity-notes" rows={6} maxLength={8000} value={notes} onChange={(e) => setNotes(e.target.value)} required />
    </div>
    {kind === "revisao" && <div className="flex flex-wrap gap-4 text-sm">
      <label className="flex items-center gap-2"><Checkbox checked={abnt} onCheckedChange={(v) => setAbnt(v === true)} /> Formatação ABNT conferida</label>
      <label className="flex items-center gap-2"><Checkbox checked={files} onCheckedChange={(v) => setFiles(v === true)} /> Arquivos conferidos</label>
    </div>}
    {kind !== "lembrete" && <div className="grid gap-3 sm:grid-cols-2" key={fileKey}>
      <div className="space-y-2"><Label htmlFor="activity-photo">Foto (opcional)</Label><Input id="activity-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /></div>
      <div className="space-y-2"><Label htmlFor="activity-audio">Áudio (opcional)</Label><Input id="activity-audio" type="file" accept="audio/mpeg,audio/mp4,audio/ogg,audio/webm,audio/wav" onChange={(e) => setAudio(e.target.files?.[0] ?? null)} /></div>
    </div>}
    <div className="flex flex-wrap items-center gap-3">
      <Button disabled={save.isPending || !notes.trim()}><Send /> {save.isPending ? "Enviando…" : kind === "lembrete" ? "Enviar lembrete" : "Concluir atividade"}</Button>
      {mentorshipReward(kind, "validada") > 0 && <span className="text-sm text-muted-foreground">+20 FlowCoins após validação da professora</span>}
    </div>
  </form>;
}

export function ActivityHistory({ activities, teacher = false, nameOf }: { activities: MonitorActivity[]; teacher?: boolean; nameOf?: (a: MonitorActivity) => string }) {
  return <div className="space-y-6">
    {activities.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma atividade registrada.</p>}
    {activities.map((a) => <article key={a.id} className="space-y-3 border-b border-border pb-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{MONITOR_ACTIVITY_KINDS.find((k) => k.value === a.kind)?.label}</h3>
        <Badge variant={a.status === "validada" ? "success" : a.status === "devolvida" ? "destructive" : "warning"}>{a.status === "pendente" ? "Aguardando validação" : a.status === "validada" ? "Validada" : "Devolvida"}</Badge>
      </div>
      {nameOf && <p className="text-sm font-medium text-primary">{nameOf(a)}</p>}
      <p className="text-xs text-muted-foreground">{fmtDateTime(a.created_at)}</p>
      <p className="whitespace-pre-wrap break-words text-sm">{a.notes}</p>
      {a.questions && <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">Perguntas: {a.questions}</p>}
      {a.kind === "revisao" && <p className="text-xs text-muted-foreground">ABNT: {a.abnt_checked ? "conferida" : "pendente"} · Arquivos: {a.files_checked ? "conferidos" : "pendentes"}</p>}
      {a.photo_path && <MonitorMedia path={a.photo_path} />}
      {a.audio_path && <MonitorMedia path={a.audio_path} audio />}
      {a.teacher_note && <p className="whitespace-pre-wrap break-words text-sm">Professora: {a.teacher_note}</p>}
      {mentorshipReward(a.kind, a.status) > 0 && <p className="text-sm font-semibold text-success">+20 FlowCoins creditados</p>}
      {teacher && a.status === "pendente" && <ActivityValidation activity={a} />}
    </article>)}
  </div>;
}
function ActivityValidation({ activity }: { activity: MonitorActivity }) {
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const validate = useMutation({
    mutationFn: async (approve: boolean) => {
      const { error } = await supabase.rpc("validate_monitor_activity", { _id: activity.id, _approve: approve, _note: note });
      if (error) throw error;
      return approve;
    },
    onSuccess: (approve) => {
      toast.success(approve ? "Atividade validada" : "Atividade devolvida");
      void qc.invalidateQueries({ queryKey: ["monitor", "activities"] });
      void qc.invalidateQueries({ queryKey: ["rewards"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return <div className="space-y-3">
    <Label htmlFor={`validation-${activity.id}`}>Devolutiva da professora</Label>
    <Textarea id={`validation-${activity.id}`} value={note} maxLength={8000} onChange={(e) => setNote(e.target.value)} rows={2} />
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => validate.mutate(true)} disabled={validate.isPending}><Check /> Validar{mentorshipReward(activity.kind, "validada") ? " · +20 FlowCoins" : ""}</Button>
      <Button size="sm" variant="outline" onClick={() => validate.mutate(false)} disabled={validate.isPending}><RotateCcw /> Devolver</Button>
    </div>
  </div>;
}