import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { useQueries, useQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, ArrowRight, ExternalLink, Loader2 } from "lucide-react";
import { TeacherBannerPanel } from "@/components/banner-cycle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { classBannersQuery, groupDetailQuery } from "@/lib/queries";
import { PRINT_STATUS_LABEL, bannerSituation, needsCorrection, nextToCorrect, sortQueue, type PrintStatus } from "@/lib/banner-print";
import { criticalReasons, parseBannerFeedback } from "@/lib/banner-review";
import { BANNER_PHASE } from "@/lib/phases";
import { projectCode } from "@/lib/project-code";
import { fmtAgo, fmtDate } from "@/lib/format";
import { formatPoints } from "@/lib/penalty";
import { cn } from "@/lib/utils";

const STATUS_BADGE: Record<PrintStatus, "muted" | "warning" | "secondary" | "highlight" | "success"> = {
  sem_arquivo: "muted",
  analise: "highlight",
  ajustes: "warning",
  reavaliar: "secondary",
  liberado: "success",
};

export type QueueRow = {
  id: string;
  name: string;
  code: string | null;
  classId: string;
  className: string;
  status: PrintStatus;
  /** When the banner started waiting on the teacher. */
  since: string | null;
  critical: boolean;
  /** "V2 até …" while the group owes a version, "V2 entregue" when it arrived. */
  detail: string | null;
  overdue: boolean;
  /** Banner grade the teacher launched (3º bimestre), before discounts. */
  grade: number | null;
  /** Class deadline of the banner stage. */
  stageDue: string | null;
  /** When the group delivered the banner stage. */
  delivered: string | null;
};

type QueueClass = { id: string; name: string; code_label: string | null };

/** Every group's banner across the teacher's classes, in correction order. */
export function useBannerQueue(classes: QueueClass[]): { rows: QueueRow[]; loading: boolean } {
  const results = useQueries({ queries: classes.map((c) => classBannersQuery(c.id)) });
  const rows = classes.flatMap((c, i) =>
    (results[i]?.data ?? []).map((g): QueueRow => {
      const p = g.projects;
      const reviews = p?.banner_reviews ?? [];
      const situation = bannerSituation({ hasFile: !!p?.banner_file_path, approved: !!p?.banner_print_approvals, reviews });
      const status = situation.status;
      const delivered = p?.phase_submissions.find((s) => s.phase_number === BANNER_PHASE)?.submitted_at ?? null;
      const resent = reviews.map((r) => r.resubmitted_at).filter((d): d is string => !!d).sort().at(-1) ?? null;
      const diag = [...(p?.banner_diagnoses ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
      return {
        id: g.id,
        name: g.group_name,
        code: p ? projectCode(p.area_code, c.code_label, p.code_number) : null,
        classId: c.id,
        className: c.name,
        status,
        detail: situation.detail,
        overdue: situation.overdue,
        grade: (() => {
          const score = (g.grades ?? []).find((x) => x.trimester === 3)?.score;
          return score === undefined || score === null ? null : Number(score);
        })(),
        stageDue: (g.classes?.schedules ?? []).find((s) => s.phase_number === BANNER_PHASE)?.due_date ?? null,
        delivered,
        since: status === "reavaliar" ? resent : status === "analise" ? delivered : null,
        critical: !!diag && diag.file_path === p?.banner_file_path && criticalReasons(parseBannerFeedback(diag.feedback)).length > 0,
      };
    }),
  );
  return { rows: sortQueue(rows), loading: results.some((r) => r.isPending) };
}

/** Teacher: all banners in one place, corrected one after the other without opening each group's page. */
export function BannerQueue({
  rows,
  loading,
  selectedId,
  onSelect,
  showClass,
}: {
  rows: QueueRow[];
  loading: boolean;
  selectedId: string | undefined;
  onSelect: (groupId: string, replace?: boolean) => void;
  /** Show the class under each group (when several classes are listed together). */
  showClass: boolean;
}) {
  const queue = rows.filter((r) => r.status !== "sem_arquivo");
  const missing = rows.filter((r) => r.status === "sem_arquivo");
  const pending = queue.filter((r) => needsCorrection(r.status)).length;
  const at = queue.findIndex((r) => r.id === selectedId);
  const current = at >= 0 ? queue[at] : undefined;
  const first = queue[0]?.id;

  // Opens on the banner that has waited longest; the choice goes to the address so it survives a reload.
  useEffect(() => {
    if (!loading && !current && first) onSelect(first, true);
  }, [loading, current, first, onSelect]);

  if (loading) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Carregando os banners…
      </p>
    );
  }
  if (queue.length === 0) {
    return (
      <div className="card-paper p-6 text-sm text-muted-foreground">
        Nenhum grupo enviou o arquivo do banner ainda.
        {missing.length > 0 && ` ${missing.length} grupo(s) sem arquivo.`}
      </div>
    );
  }

  const prev = at > 0 ? queue[at - 1] : undefined;
  const next = at >= 0 ? queue[at + 1] : undefined;
  const upNext = nextToCorrect(queue, current?.id ?? null);

  return (
    <div className="grid gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="md:sticky md:top-4 md:self-start">
        <p className="mb-2 text-sm font-medium text-foreground">
          {pending === 0 ? "Nada esperando por você" : `${pending} esperando por você`}
          <span className="font-normal text-muted-foreground"> · {queue.length} com arquivo</span>
        </p>
        <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1 md:max-h-[70vh]" aria-label="Fila de banners">
          {queue.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                aria-current={r.id === current?.id}
                onClick={() => onSelect(r.id)}
                className={cn(
                  "w-full rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  r.id === current?.id ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted",
                )}
              >
                <span className="flex items-center gap-1.5 font-medium text-foreground">
                  {r.critical && <AlertTriangle className="size-3.5 shrink-0 text-destructive" aria-label="Atenção crítica" />}
                  <span className="min-w-0 truncate">{r.name}</span>
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {[r.code, showClass ? r.className : null].filter(Boolean).join(" · ") || "Sem código"}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-1.5">
                  <Badge variant={STATUS_BADGE[r.status]}>{PRINT_STATUS_LABEL[r.status]}</Badge>
                  {r.since && needsCorrection(r.status) && <span className="text-xs text-muted-foreground">{fmtAgo(r.since)}</span>}
                </span>
                {r.detail && r.status === "ajustes" && (
                  <span className={cn("mt-1 block text-xs", r.overdue ? "font-medium text-destructive" : "text-muted-foreground")}>
                    {r.detail}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
        {missing.length > 0 && (
          <p className="mt-3 text-xs text-muted-foreground">
            Sem arquivo ainda ({missing.length}): {missing.map((r) => r.name).join("; ")}.
          </p>
        )}
      </aside>

      {current && (
        <div className="min-w-0">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold">{current.name}</h2>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>{[current.code, current.className].filter(Boolean).join(" · ")}</span>
                <Badge variant={STATUS_BADGE[current.status]}>{PRINT_STATUS_LABEL[current.status]}</Badge>
                {current.detail && (
                  <span className={current.overdue ? "font-medium text-destructive" : undefined}>{current.detail}</span>
                )}
                <Link
                  to="/professora/grupo/$groupId"
                  params={{ groupId: current.id }}
                  className="inline-flex items-center gap-1 underline underline-offset-2"
                >
                  Página do grupo <ExternalLink className="size-3" />
                </Link>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button variant="outline" size="sm" disabled={!prev} onClick={() => prev && onSelect(prev.id)}>
                <ArrowLeft /> Anterior
              </Button>
              <Button variant="outline" size="sm" disabled={!next} onClick={() => next && onSelect(next.id)}>
                Próximo <ArrowRight />
              </Button>
            </div>
          </div>

          {!needsCorrection(current.status) && upNext && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/10 p-3 text-sm">
              <span className="min-w-0">
                Este banner não espera por você agora. Próximo da fila: <strong>{upNext.name}</strong>.
              </span>
              <Button size="sm" onClick={() => onSelect(upNext.id)}>
                Corrigir o próximo <ArrowRight />
              </Button>
            </div>
          )}

          <div className="card-paper p-6">
            <QueueItem key={current.id} groupId={current.id} />
          </div>
        </div>
      )}
    </div>
  );
}

function QueueItem({ groupId }: { groupId: string }) {
  const detail = useQuery(groupDetailQuery(groupId));
  if (detail.isPending) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Abrindo o banner…
      </p>
    );
  }
  const group = detail.data;
  const project = group?.projects;
  if (detail.isError || !group || !group.classes || !project) {
    return <p className="text-sm text-destructive">Não foi possível abrir este grupo. Tente de novo.</p>;
  }
  return (
    <TeacherBannerPanel
      groupId={groupId}
      project={project}
      perDay={Number(group.classes.late_penalty_per_day)}
      grade={(group.grades ?? []).find((g) => g.trimester === 3) ?? null}
      delivered={(project.phase_submissions ?? []).some((s) => s.phase_number === BANNER_PHASE)}
      groupName={group.group_name}
      code={projectCode(project.area_code, group.classes.code_label, project.code_number)}
      members={(group.group_members ?? []).map((m) => ({ name: m.profiles?.name, whatsapp: m.whatsapp }))}
    />
  );
}

/** What the "Prazo" column says for one banner, and whether it is late. */
function boardDeadline(r: QueueRow): { text: string; late: boolean } {
  if (r.status === "ajustes") return { text: r.detail ?? "Aguardando nova versão", late: r.overdue };
  if (r.status === "reavaliar") return { text: `${r.detail ?? "Nova versão entregue"}${r.since ? ` · ${fmtAgo(r.since)}` : ""}`, late: false };
  if (r.status === "analise") return { text: r.delivered ? `Entregue em ${fmtDate(r.delivered)}` : "Arquivo enviado, etapa não entregue", late: false };
  if (r.status === "liberado") return { text: "Concluído", late: false };
  if (!r.stageDue) return { text: "Sem prazo definido", late: false };
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Cuiaba" });
  const late = r.stageDue.slice(0, 10) < today;
  return { text: late ? `Atrasado · o prazo era ${fmtDate(r.stageDue)}` : `Banner até ${fmtDate(r.stageDue)}`, late };
}

/** Teacher: every banner in one table with situation, grade and deadline, to see what is still to correct. */
export function BannerBoard({
  rows,
  loading,
  showClass,
  onOpen,
}: {
  rows: QueueRow[];
  loading: boolean;
  showClass: boolean;
  /** Opens the group in the correction queue. */
  onOpen: (groupId: string) => void;
}) {
  if (loading) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> Carregando os banners…
      </p>
    );
  }
  if (rows.length === 0) return <div className="card-paper p-6 text-sm text-muted-foreground">Nenhum grupo nesta turma ainda.</div>;
  const count = (s: PrintStatus[]) => rows.filter((r) => s.includes(r.status)).length;
  const withFile = rows.filter((r) => r.status !== "sem_arquivo");
  const tiles: { label: string; value: number; strong?: boolean }[] = [
    { label: "Esperando sua correção", value: count(["analise", "reavaliar"]), strong: true },
    { label: "Aguardando o grupo", value: count(["ajustes"]) },
    { label: "Liberados para a gráfica", value: count(["liberado"]) },
    { label: "Sem arquivo", value: count(["sem_arquivo"]) },
    { label: "Sem nota lançada", value: withFile.filter((r) => r.grade === null).length },
  ];
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className={cn("rounded-lg border p-3", t.strong && t.value > 0 ? "border-primary bg-primary/10" : "border-border bg-card")}>
            <dd className="text-2xl font-semibold text-foreground">{t.value}</dd>
            <dt className="text-xs text-muted-foreground">{t.label}</dt>
          </div>
        ))}
      </dl>
      <div className="card-paper overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-3 font-medium">Grupo</th>
              <th className="px-4 py-3 font-medium">Situação</th>
              <th className="px-4 py-3 font-medium">Nota</th>
              <th className="px-4 py-3 font-medium">Prazo</th>
              <th className="px-4 py-3 font-medium">
                <span className="sr-only">Abrir</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const due = boardDeadline(r);
              return (
                <tr key={r.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-1.5 font-medium text-foreground">
                      {r.critical && <AlertTriangle className="size-3.5 shrink-0 text-destructive" aria-label="Atenção crítica" />}
                      {r.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {[r.code, showClass ? r.className : null].filter(Boolean).join(" · ") || "Sem código"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={STATUS_BADGE[r.status]}>{PRINT_STATUS_LABEL[r.status]}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {r.grade !== null ? (
                      <strong className="text-foreground">{formatPoints(r.grade)}</strong>
                    ) : (
                      <span className="text-muted-foreground">{r.status === "sem_arquivo" ? "—" : "Pendente"}</span>
                    )}
                  </td>
                  <td className={cn("px-4 py-3", due.late ? "font-medium text-destructive" : "text-muted-foreground")}>{due.text}</td>
                  <td className="px-4 py-3 text-right">
                    {r.status === "sem_arquivo" ? (
                      <Button asChild variant="ghost" size="sm">
                        <Link to="/professora/grupo/$groupId" params={{ groupId: r.id }}>
                          Ver grupo
                        </Link>
                      </Button>
                    ) : (
                      <Button variant={needsCorrection(r.status) ? "default" : "outline"} size="sm" onClick={() => onOpen(r.id)}>
                        {needsCorrection(r.status) ? "Corrigir" : "Abrir"} <ArrowRight />
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        A nota é a que você lançou para o banner (3º bimestre), antes dos descontos por atraso. “Pendente” = banner enviado sem nota lançada.
      </p>
    </div>
  );
}
