import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, ClipboardList, RefreshCw, ShoppingBag, Users } from "lucide-react";
import { monitorWorkspaceQuery, monitorDetailQuery, monitorActivitiesQuery } from "@/lib/monitor-queries";
import { meQuery } from "@/lib/queries";
import { PHASES } from "@/lib/phases";
import type { MonitorTeam } from "@/lib/monitor-rules";
import { fmtDateTime } from "@/lib/format";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { PageHeader } from "./page-header";
import { GroupCheckin } from "./group-checkin";
import { MonitorMedia } from "./monitor-media";
import { MonitorActivityForm, ActivityHistory } from "./monitor-activities";

export function MonitorWorkspace() {
  const { data: teams, refetch } = useSuspenseQuery(monitorWorkspaceQuery);
  const [selected, setSelected] = useState<string | null>(null);
  const team = teams.find((t) => t.id === selected);
  return <>
    <PageHeader eyebrow="Monitor (3ª série)" title="Minhas tutorias" actions={<>
      <Button asChild variant="outline"><Link to="/aluno"><ArrowLeft /> Meus projetos</Link></Button>
      <Button asChild variant="highlight"><Link to="/aluno/lojinha"><ShoppingBag /> FlowCoins</Link></Button>
      <Button size="icon" variant="outline" aria-label="Atualizar tutorias" onClick={() => void refetch()}><RefreshCw /></Button>
    </>} />
    {team ? <><Button variant="ghost" className="mb-4" onClick={() => setSelected(null)}><ArrowLeft /> Todas as equipes</Button><TeamWorkspace key={team.id} team={team} /></> :
      <section className="grid gap-4 sm:grid-cols-2">
        {teams.map((t) => <article key={t.id} className="card-paper min-w-0 space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2"><Badge variant="secondary">{t.class_name}</Badge>{t.elementary_year && <Badge variant="muted">Escriba · {t.elementary_year}º ano</Badge>}</div>
          <h2 className="break-words text-xl font-semibold">{t.group_name}</h2>
          {t.title && <p className="break-words text-sm text-muted-foreground">{t.title}</p>}
          <Button variant="outline" onClick={() => setSelected(t.id)}><Users /> Acompanhar equipe</Button>
        </article>)}
        {teams.length === 0 && <p className="text-muted-foreground">Nenhuma equipe designada pela professora.</p>}
      </section>}
  </>;
}
function TeamWorkspace({ team }: { team: MonitorTeam }) {
  const { data: detail, refetch } = useSuspenseQuery(monitorDetailQuery(team.group_id));
  const { data: activities } = useSuspenseQuery(monitorActivitiesQuery(team.group_id));
  const { data: me } = useSuspenseQuery(meQuery);
  const columns = [
    { label: "A fazer", phases: PHASES.filter((p) => !detail.submissions.some((s) => s.phase_number === p.number) && p.number !== team.current_phase), tone: "text-muted-foreground" },
    { label: "Em andamento", phases: PHASES.filter((p) => p.number === team.current_phase && !detail.submissions.some((s) => s.phase_number === p.number)), tone: "text-primary" },
    { label: "Entregue", phases: PHASES.filter((p) => detail.submissions.some((s) => s.phase_number === p.number)), tone: "text-success" },
  ];
  return <div className="min-w-0 space-y-5">
    <header className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm text-muted-foreground">{team.class_name}</p><h2 className="break-words text-2xl font-semibold">{team.group_name}</h2></div><Button variant="outline" size="icon" aria-label="Atualizar equipe" onClick={() => void refetch()}><RefreshCw /></Button></header>
    <Tabs defaultValue="kanban" className="min-w-0">
      <div className="overflow-x-auto pb-2"><TabsList className="w-max justify-start">
        <TabsTrigger value="kanban">Etapas</TabsTrigger><TabsTrigger value="diary">Diário</TabsTrigger><TabsTrigger value="drafts">Rascunhos</TabsTrigger><TabsTrigger value="checkin">Check-in</TabsTrigger><TabsTrigger value="activity">Atividades</TabsTrigger>
      </TabsList></div>
      <TabsContent value="kanban"><div className="grid gap-5 md:grid-cols-3">{columns.map((col) => <section key={col.label} className="space-y-3">
        <h3 className={`border-b border-border pb-2 font-semibold ${col.tone}`}>{col.label} · {col.phases.length}</h3>
        {col.phases.map((p) => <article key={p.number} className="rounded-md border border-border bg-card p-3">
          <p className="text-sm font-medium">{p.number}. {p.name}</p><p className="mt-1 text-xs text-muted-foreground">Prazo: {fmtDateTime(detail.schedules.find((s) => s.phase_number === p.number)?.due_date)}</p>
        </article>)}
      </section>)}</div></TabsContent>
      <TabsContent value="diary"><section className="space-y-5">
        <h3 className="flex items-center gap-2 text-lg font-semibold"><BookOpen className="size-5 text-primary" /> Diário de bordo</h3>
        {detail.diary.map((d) => <article key={d.id} className="space-y-3 border-b border-border pb-4"><p className="text-sm font-medium">{d.entry_date.split("-").reverse().join("/")}</p><p className="whitespace-pre-wrap break-words text-sm">{d.content}</p>{d.photo_path && <MonitorMedia path={d.photo_path} diaryPhoto />}{d.audio_path && <MonitorMedia path={d.audio_path} audio />}</article>)}
        {detail.diary.length === 0 && <p className="text-sm text-muted-foreground">Nenhum registro no diário.</p>}
        {activities.some((a) => a.kind === "escriba") && <><h3 className="font-semibold">Registros do escriba</h3><ActivityHistory activities={activities.filter((a) => a.kind === "escriba")} /></>}
      </section></TabsContent>
      <TabsContent value="drafts"><section className="space-y-6">{[{ label: "Introdução", text: detail.introduction }, { label: "Referências", text: detail.references_list }].map((d) => <div key={d.label}><h3 className="mb-3 text-lg font-semibold">{d.label}</h3><p className="whitespace-pre-wrap break-words border-l-2 border-secondary pl-4 text-sm">{d.text || "Ainda não há texto salvo."}</p></div>)}</section></TabsContent>
      <TabsContent value="checkin"><GroupCheckin groupId={team.group_id} /></TabsContent>
      <TabsContent value="activity"><section className="space-y-8">
        <h3 className="flex items-center gap-2 text-lg font-semibold"><ClipboardList className="size-5 text-primary" /> Nova atividade</h3>
        {me && <MonitorActivityForm team={team} monitorId={me.id} />}
        <h3 className="border-t border-border pt-5 text-lg font-semibold">Histórico</h3><ActivityHistory activities={activities} />
      </section></TabsContent>
    </Tabs>
  </div>;
}