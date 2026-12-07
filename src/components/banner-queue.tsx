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
import { fmtAgo } from "@/lib/format";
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
