import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Plus, UserRoundCheck, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { teacherRosterQuery } from "@/lib/queries";
import { monitorAssignmentsQuery, monitorActivitiesQuery, myMonitorsQuery } from "@/lib/monitor-queries";
import { MonitorInvitesDialog } from "./monitor-invites";
import { PageHeader } from "./page-header";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Checkbox } from "./ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { ActivityHistory } from "./monitor-activities";
import { GroupCheckin } from "./group-checkin";

export function TeacherMonitors() {
  const qc = useQueryClient();
  const { data: classes } = useSuspenseQuery(teacherRosterQuery);
  const { data: assignments } = useSuspenseQuery(monitorAssignmentsQuery);
  const { data: activities } = useSuspenseQuery(monitorActivitiesQuery());
  const groups = classes.flatMap((c) => c.groups.map((g) => ({ id: g.id, name: g.group_name, className: c.name })));
  const { data: invited } = useSuspenseQuery(myMonitorsQuery);
  const students = [...new Map([
    ...invited.map((m) => [m.monitor_id, { id: m.monitor_id, name: m.name, className: "Monitor convidado" }] as const),
    ...classes.flatMap((c) => c.groups.flatMap((g) => g.group_members.map((m) => [m.student_id, { id: m.student_id, name: m.profiles?.name ?? "Aluno", className: c.name }] as const))),
  ]).values()];
  const [studentId, setStudentId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [year, setYear] = useState("none");
  const [confirmed, setConfirmed] = useState(false);
  const [status, setStatus] = useState("pendente");
  const [checkinGroup, setCheckinGroup] = useState("");
  const assign = useMutation({
    mutationFn: async () => {
      if (!confirmed) throw new Error("Confirme que o monitor é aluno da 3ª série.");
      const { error } = await supabase.rpc("assign_monitor", { _monitor_id: studentId, _group_id: groupId, ...(year !== "none" ? { _elementary_year: Number(year) } : {}) });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Monitor designado para a equipe"); setStudentId(""); setGroupId(""); setConfirmed(false); void qc.invalidateQueries({ queryKey: ["monitor"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("remove_monitor_assignment", { _id: id });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Tutoria encerrada; histórico preservado"); void qc.invalidateQueries({ queryKey: ["monitor"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  return <>
    <PageHeader eyebrow="Professora mentora" title="Monitoria de pares" actions={<MonitorInvitesDialog />} />
    <Tabs defaultValue="tutors">
      <TabsList><TabsTrigger value="tutors">Tutorias</TabsTrigger><TabsTrigger value="validation">Validações · {activities.filter((a) => a.status === "pendente").length}</TabsTrigger><TabsTrigger value="checkins">Check-ins</TabsTrigger></TabsList>
      <TabsContent value="tutors" className="space-y-8 pt-4">
        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-semibold"><UserRoundCheck className="size-5 text-primary" /> Designar monitor</h2>
          <form onSubmit={(e) => { e.preventDefault(); assign.mutate(); }} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="monitor-student">Aluno monitor (3ª série)</Label><Select value={studentId} onValueChange={setStudentId}><SelectTrigger id="monitor-student"><SelectValue placeholder="Escolha o aluno" /></SelectTrigger><SelectContent>{students.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} · {s.className}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label htmlFor="monitor-team">Equipe sob tutoria</Label><Select value={groupId} onValueChange={setGroupId}><SelectTrigger id="monitor-team"><SelectValue placeholder="Escolha a equipe" /></SelectTrigger><SelectContent>{groups.map((g) => <SelectItem key={g.id} value={g.id}>{g.name} · {g.className}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-2"><Label htmlFor="scribe-year">Autorização como escriba</Label><Select value={year} onValueChange={setYear}><SelectTrigger id="scribe-year"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Sem autorização de escriba</SelectItem>{[1,2,3,4,5].map((n) => <SelectItem key={n} value={String(n)}>Fundamental I · {n}º ano</SelectItem>)}</SelectContent></Select></div>
            </div>
            <label className="flex items-start gap-2 text-sm"><Checkbox checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} /><span>Confirmo que este monitor é aluno da 3ª série do Ensino Médio.</span></label>
            <Button disabled={assign.isPending || !studentId || !groupId || !confirmed}><Plus /> Designar monitor</Button>
          </form>
        </section>
        <section className="space-y-4 border-t border-border pt-5">
          <h2 className="text-xl font-semibold">Tutorias ativas</h2>
          {assignments.map((a) => <article key={a.id} className="flex items-start justify-between gap-3 border-b border-border pb-4">
            <div className="min-w-0"><p className="break-words font-semibold">{students.find((s) => s.id === a.monitor_id)?.name ?? "Monitor"}</p><p className="break-words text-sm text-muted-foreground">{groups.find((g) => g.id === a.group_id)?.name} · {groups.find((g) => g.id === a.group_id)?.className}</p>{a.elementary_year && <p className="text-xs text-primary">Escriba autorizado · {a.elementary_year}º ano</p>}</div>
            <Button size="icon" variant="outline" aria-label="Encerrar tutoria" disabled={remove.isPending} onClick={() => { if (window.confirm("Encerrar esta tutoria? O histórico será preservado.")) remove.mutate(a.id); }}><X /></Button>
          </article>)}
          {assignments.length === 0 && <p className="text-muted-foreground">Nenhuma tutoria designada.</p>}
        </section>
      </TabsContent>
      <TabsContent value="validation" className="space-y-6 pt-4">
        <Select value={status} onValueChange={setStatus}><SelectTrigger className="max-w-xs" aria-label="Filtrar atividades"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pendente">Aguardando validação</SelectItem><SelectItem value="validada">Validadas</SelectItem><SelectItem value="devolvida">Devolvidas</SelectItem><SelectItem value="all">Todas</SelectItem></SelectContent></Select>
        <ActivityHistory teacher activities={activities.filter((a) => status === "all" || a.status === status)} nameOf={(a) => `${students.find((s) => s.id === a.monitor_id)?.name ?? "Monitor"} · ${groups.find((g) => g.id === a.group_id)?.name ?? "Equipe"}`} />
      </TabsContent>
      <TabsContent value="checkins" className="space-y-5 pt-4">
        <Select value={checkinGroup} onValueChange={setCheckinGroup}><SelectTrigger aria-label="Equipe para check-in"><SelectValue placeholder="Escolha a equipe" /></SelectTrigger><SelectContent>{groups.map((g) => <SelectItem key={g.id} value={g.id}>{g.name} · {g.className}</SelectItem>)}</SelectContent></Select>
        {checkinGroup && <GroupCheckin key={checkinGroup} groupId={checkinGroup} />}
      </TabsContent>
    </Tabs>
  </>;
}