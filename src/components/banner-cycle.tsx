import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  CalendarClock,
  CheckCircle2,
  Columns2,
  Download,
  FileUp,
  GitCompare,
  Loader2,
  MessageCircle,
  PenLine,
  Printer,
  RefreshCw,
  Send,
  Sparkles,
  StickyNote,
  Trash2,
  Undo2,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { BUCKET, BannerFileLink, bannerFileProblem, safeFileName } from "@/components/banner-stage";
import { BannerViewer } from "@/components/banner-viewer";
import { BannerReportButton } from "@/components/banner-report";
import { allMarks, type PostIt } from "@/lib/banner-overlay";
import type { ReportRound } from "@/lib/banner-report";
import { DiagnoseButton, DiagnosisRunning, DiagnosisView, useDiagnoseBanner } from "@/components/banner-diagnosis";
import { syncBannerToDrive } from "@/lib/banner-drive.functions";
import { fileFingerprint, parseBannerFeedback, responseProblem, type BannerAxisScore } from "@/lib/banner-review";
import { compareBannerVersions, suggestBannerFix } from "@/lib/banner-review.functions";
import {
  QUICK_NOTES,
  appendNote,
  fixNote,
  printFileName,
  quickFindings,
  reviewNotices,
  rewriteNote,
  type BannerFix,
  type NoticeMember,
  type QuickFinding,
  type QuickKey,
} from "@/lib/banner-print";
import { downloadBannerAs } from "@/lib/banner-files";
import { waLink } from "@/lib/reminders";
import { bannerComparisonsQuery, bannerDiagnosesQuery, bannerGuidanceQuery, bannerRoundsQuery, meQuery } from "@/lib/queries";
import { daysLate, formatPoints, phasePenalty } from "@/lib/penalty";
import { fmtDateTime } from "@/lib/format";
import { format } from "date-fns";
import type { QueryClient } from "@tanstack/react-query";

/**
 * After a feedback round or a print release changes: the group's page, every teacher list that shows the banner
 * situation or counts the V2 deadline (queue, class, grades, exports) and the class pages are read again.
 */
function refreshBanner(qc: QueryClient, groupId: string) {
  qc.invalidateQueries({ queryKey: ["group", groupId] });
  qc.invalidateQueries({ queryKey: ["teacher"] });
  qc.invalidateQueries({ queryKey: ["class"] });
}

type Review = Database["public"]["Tables"]["banner_reviews"]["Row"];
type ProjectBanner = {
  id: string;
  banner_file_path: string | null;
  banner_file_name: string | null;
  banner_file_hash: string | null;
  banner_reviews?: Review[] | null;
  banner_print_approvals?: { approved_at: string; file_path: string } | null;
  banner_post_its?: PostItRow[] | null;
};
type PostItRow = Database["public"]["Tables"]["banner_post_its"]["Row"];

/** The teacher's post-its that belong to one banner file (a new version starts clean). */
const postItsOf = (project: ProjectBanner, path: string | null | undefined): PostIt[] =>
  (project.banner_post_its ?? []).filter((p) => !!path && p.file_path === path).map((p) => ({ id: p.id, x: p.x, y: p.y, note: p.note }));

const byRoundDesc = (a: Review, b: Review) => b.round - a.round;

const reportRounds = (reviews: Review[]): ReportRound[] =>
  reviews.map((r) => ({
    round: r.round,
    notes: r.notes ?? "",
    due: fmtDateTime(r.resubmit_due_at),
    resubmittedAt: r.resubmitted_at ? fmtDateTime(r.resubmitted_at) : null,
    response: r.student_response,
  }));

/** "Enviada com 2 dias de atraso: −1,0 ponto na nota do banner." */
function lateText(days: number, penalty: number) {
  if (days <= 0) return "Enviada dentro do prazo, sem desconto.";
  return `Enviada com ${days} dia(s) de atraso: −${formatPoints(penalty)} ponto(s) na nota do banner (3º bimestre).`;
}

function RoundStatus({ review, perDay }: { review: Review; perDay: number }) {
  const days = daysLate(review.resubmit_due_at, review.resubmitted_at);
  const penalty = phasePenalty(days, perDay);
  if (review.resubmitted_at)
    return (
      <p className={days > 0 ? "text-sm text-destructive" : "text-sm text-success"}>
        Nova versão em {fmtDateTime(review.resubmitted_at)}. {lateText(days, penalty)}
      </p>
    );
  return (
    <p className={days > 0 ? "text-sm font-medium text-destructive" : "text-sm text-muted-foreground"}>
      {days > 0
        ? `O prazo passou há ${days} dia(s): desconto de ${formatPoints(penalty)} ponto(s) até agora (${formatPoints(perDay)} por dia).`
        : `Aguardando a nova versão até ${fmtDateTime(review.resubmit_due_at)}. Depois disso, desconta ${formatPoints(perDay)} ponto por dia.`}
    </p>
  );
}

function ReviewCard({ review, perDay, children }: { review: Review; perDay: number; children?: React.ReactNode }) {
  return (
    <li className="space-y-3 rounded-lg border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-foreground">
          Devolutiva da versão {review.round} → versão {review.round + 1}
        </p>
        <Badge variant={review.resubmitted_at ? "success" : "warning"}>
          <CalendarClock className="mr-1 size-3" /> Prazo: {fmtDateTime(review.resubmit_due_at)}
        </Badge>
      </div>
      {review.notes && <p className="whitespace-pre-wrap text-sm text-foreground">{review.notes}</p>}
      <div className="flex flex-wrap gap-2">
        {review.annotated_file_path && (
          <BannerFileLink path={review.annotated_file_path} name={`Banner corrigido: ${review.annotated_file_name ?? "arquivo"}`} />
        )}
        {review.reviewed_file_path && (
          <BannerFileLink path={review.reviewed_file_path} name={`Versão ${review.round}: ${review.reviewed_file_name ?? "arquivo"}`} />
        )}
        {review.resubmitted_file_path && (
          <BannerFileLink path={review.resubmitted_file_path} name={`Versão ${review.round + 1}: ${review.resubmitted_file_name ?? "arquivo"}`} />
        )}
      </div>
      {review.student_response && (
        <div className="rounded-md border border-secondary/40 bg-secondary/10 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-foreground">Resposta do grupo</p>
          <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{review.student_response}</p>
        </div>
      )}
      <RoundStatus review={review} perDay={perDay} />
      {children}
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Student                                                             */
/* ------------------------------------------------------------------ */

function ResubmitForm({ groupId, project, review }: { groupId: string; project: ProjectBanner; review: Review }) {
  const qc = useQueryClient();
  const diagnose = useDiagnoseBanner(groupId);
  const copyToDrive = useServerFn(syncBannerToDrive);
  const compare = useServerFn(compareBannerVersions);
  const [response, setResponse] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const problem = responseProblem(response);
  const next = review.round + 1;

  async function send(file: File) {
    if (problem) return void toast.error(problem);
    const fileProblem = bannerFileProblem(file);
    if (fileProblem) return void toast.error(fileProblem);
    setBusy(true);
    try {
      const hash = await fileFingerprint(file);
      if (project.banner_file_hash && hash === project.banner_file_hash) {
        toast.error("O arquivo enviado é idêntico ao anterior. Faça as alterações antes de reenviar.");
        return;
      }
      const path = `${groupId}/v${next}-${Date.now()}-${safeFileName(file.name)}`;
      const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
      if (up.error) throw up.error;
      const { data: at, error } = await supabase.rpc("resubmit_banner", {
        _review_id: review.id,
        _path: path,
        _name: file.name,
        _hash: hash,
        _response: response.trim(),
      });
      if (error) {
        await supabase.storage.from(BUCKET).remove([path]);
        throw error;
      }
      await supabase.from("project_contributions").insert({
        project_id: project.id,
        student_id: (await supabase.auth.getUser()).data.user?.id ?? "",
        section_name: "banner_file_path",
        char_count_added: 1000,
      });
      const days = daysLate(review.resubmit_due_at, at ?? new Date().toISOString());
      const perDayMsg = days > 0 ? `Atraso de ${days} dia(s).` : "Dentro do prazo.";
      toast.success(`Versão ${next} enviada em ${fmtDateTime(at)}. ${perDayMsg}`);
      setResponse("");
      qc.invalidateQueries({ queryKey: ["group", groupId] });
      diagnose.mutate();
      compare({ data: { reviewId: review.id } }).catch((e) => console.warn("Banner comparison failed", e));
      copyToDrive({ data: { groupId } }).catch((e) => console.warn("Banner Drive copy failed", e));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-primary/40 bg-primary/5 p-4">
      <p className="font-medium text-foreground">Responder à devolutiva e enviar a versão {next}</p>
      <div className="space-y-2">
        <Label htmlFor={`response-${review.id}`}>O que vocês mudaram nesta versão? (obrigatório)</Label>
        <Textarea
          id={`response-${review.id}`}
          rows={4}
          value={response}
          onChange={(e) => setResponse(e.target.value)}
          placeholder="Ex.: Incluímos a 3ª referência (SILVA, 2023), aumentamos a fonte dos Resultados para 28 pt e refizemos o gráfico com legenda."
        />
        {problem && response.length > 0 && <p className="text-xs text-destructive">{problem}</p>}
      </div>
      <input
        ref={input}
        type="file"
        accept="application/pdf,image/png,image/jpeg"
        className="hidden"
        aria-label="Nova versão do banner"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void send(f);
        }}
      />
      <Button type="button" onClick={() => input.current?.click()} disabled={!!problem || busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Send />} Escolher arquivo e enviar versão {next}
      </Button>
      <p className="text-xs text-muted-foreground">
        O FECITI Flow registra a data e a hora do envio. Se o arquivo for idêntico ao anterior, o envio é recusado. A professora recebe a
        sua resposta e uma comparação entre as duas versões.
      </p>
    </div>
  );
}

/** Student side of the banner corrector: AI guidance (no scores) and the teacher's feedback rounds. */
export function StudentBannerCorrector({
  groupId,
  project,
  perDay,
  groupName,
  code,
}: {
  groupId: string;
  project: ProjectBanner;
  perDay: number;
  groupName: string;
  code: string | null;
}) {
  const qc = useQueryClient();
  const guidance = useQuery(bannerGuidanceQuery(groupId));
  const reviews = [...(project.banner_reviews ?? [])].sort(byRoundDesc);
  // A feedback round sent while this page is open shows up within ~20 s, no reload needed.
  const rounds = useQuery(bannerRoundsQuery(project.id));
  const known = (project.banner_reviews ?? [])
    .map((r) => `${r.id}:${r.resubmitted_at ?? ""}:${r.updated_at}`)
    .sort()
    .join("|");
  useEffect(() => {
    if (rounds.data !== undefined && rounds.data !== known) qc.invalidateQueries({ queryKey: ["group", groupId] });
  }, [rounds.data, known, qc, groupId]);
  const latest = guidance.data?.[0];
  const stale = !!latest && latest.file_path !== project.banner_file_path;
  const [onBanner, setOnBanner] = useState(false);
  const postIts = useMemo(() => postItsOf(project, project.banner_file_path), [project]);
  // Same numbers as in the diagnosis below and in the PDF.
  const stuck = useMemo(
    () => allMarks(latest && !stale ? parseBannerFeedback(latest.feedback).annotations : [], postIts),
    [latest, stale, postIts],
  );

  return (
    <div className="mt-8 space-y-6 border-t border-border pt-6">
      {project.banner_print_approvals && (
        <p className="flex items-start gap-2 rounded-lg border border-success/40 bg-success/10 p-3 text-sm text-foreground">
          <Printer className="mt-0.5 size-4 shrink-0 text-success" />
          <span>
            <strong>Banner liberado para a gráfica</strong> em {fmtDateTime(project.banner_print_approvals.approved_at)}. A professora
            aprovou esta versão para impressão; o arquivo não muda mais.
          </span>
        </p>
      )}
      {postIts.length > 0 && project.banner_file_path && (
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-lg font-semibold">
            <StickyNote className="size-5 text-primary" /> Post-its da professora no banner
          </h3>
          <ul className="space-y-2">
            {stuck
              .filter((m) => m.author)
              .map((m) => (
                <li key={m.id} className="rounded-lg border border-highlight bg-highlight/20 p-3 text-sm text-foreground">
                  <strong>{m.n}.</strong> {m.note}
                </li>
              ))}
          </ul>
          <Button type="button" variant={onBanner ? "secondary" : "outline"} size="sm" aria-expanded={onBanner} onClick={() => setOnBanner(!onBanner)}>
            <StickyNote /> {onBanner ? "Fechar o banner" : "Ver os post-its sobre o banner"}
          </Button>
          {onBanner && (
            <BannerViewer
              path={project.banner_file_path}
              fileName={project.banner_file_name}
              marks={stuck}
              className="h-[75vh] overflow-hidden rounded-lg border border-border"
            />
          )}
        </section>
      )}
      {reviews.length > 0 && (
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-lg font-semibold">
            <PenLine className="size-5 text-primary" /> Devolutiva da professora
          </h3>
          <ul className="space-y-3">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} perDay={perDay}>
                {!r.resubmitted_at && <ResubmitForm groupId={groupId} project={project} review={r} />}
              </ReviewCard>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Diagnóstico da IA</h3>
            <p className="text-sm text-muted-foreground">
              Pré-avaliação para a FETEC/MS e a FECITMS, comparando o banner com o projeto escrito. A professora faz a validação final.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {latest && (
              <BannerReportButton
                path={latest.file_path}
                input={{
                  audience: "student",
                  groupName,
                  code,
                  version: latest.version,
                  diagnosedAt: fmtDateTime(latest.created_at),
                  fileName: latest.file_name,
                  feedback: parseBannerFeedback(latest.feedback),
                  grade: null,
                  releasedAt: project.banner_print_approvals ? fmtDateTime(project.banner_print_approvals.approved_at) : null,
                  rounds: reportRounds(reviews),
                  postIts: postItsOf(project, latest.file_path),
                }}
              />
            )}
            <DiagnoseButton
              groupId={groupId}
              hasFile={!!project.banner_file_path}
              label={latest && !stale ? "Refazer diagnóstico" : "Pedir diagnóstico"}
            />
          </div>
        </div>
        <DiagnosisRunning groupId={groupId} />
        {stale && <p className="text-sm text-warning-foreground">O arquivo mudou depois deste diagnóstico. Peça um novo.</p>}
        {guidance.isPending ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Carregando…
          </p>
        ) : latest ? (
          <DiagnosisView
            feedback={parseBannerFeedback(latest.feedback)}
            createdAt={latest.created_at}
            version={latest.version}
            fileName={latest.file_name}
            bannerPath={latest.file_path}
            postIts={postItsOf(project, latest.file_path)}
          />
        ) : (
          <p className="text-sm italic text-muted-foreground">
            {project.banner_file_path ? "Ainda sem diagnóstico para este arquivo." : "Envie o arquivo do banner para receber o diagnóstico."}
          </p>
        )}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Teacher                                                             */
/* ------------------------------------------------------------------ */

const defaultDue = () => {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  d.setHours(23, 59, 0, 0);
  return format(d, "yyyy-MM-dd'T'HH:mm");
};

/**
 * The teacher's quick notes. Clicking one asks the AI to locate that error in the current banner
 * and propose the feedback text; a previous diagnosis only adds the occurrence badge.
 */
function QuickNotes({
  groupId,
  findings,
  onAdd,
}: {
  groupId: string;
  findings: Partial<Record<QuickKey, QuickFinding>> | null;
  onAdd: (text: string) => void;
}) {
  const suggestFn = useServerFn(suggestBannerFix);
  const [asked, setAskedState] = useState<QuickKey | null>(null);
  const askedRef = useRef<QuickKey | null>(null);
  const setAsked = (key: QuickKey | null) => {
    askedRef.current = key;
    setAskedState(key);
  };
  const [fix, setFix] = useState<BannerFix | null>(null);
  const suggest = useMutation({
    mutationFn: (key: QuickKey) => suggestFn({ data: { groupId, key } }),
    onMutate: (key) => {
      setAsked(key);
      setFix(null);
    },
    onSuccess: (result, key) => {
      // An answer for a suggestion the teacher already closed is dropped.
      if (askedRef.current === key) setFix(result);
    },
    onError: (e: Error, key) => {
      if (askedRef.current === key) setAsked(null);
      toast.error(e.message);
    },
  });
  const askedNote = QUICK_NOTES.find((q) => q.key === asked);
  const found = QUICK_NOTES.filter((q) => findings?.[q.key]).length;

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        Apontamentos rápidos: clique em um erro para a IA localizar o problema no banner e sugerir o texto da devolutiva.
        {findings
          ? found > 0
            ? " Os destacados já apareceram no diagnóstico deste arquivo."
            : " O diagnóstico anterior não destacou nenhum deles; o clique faz uma conferência nova."
          : " Você não precisa fazer o diagnóstico antes: o clique já analisa o arquivo."}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {QUICK_NOTES.map((q) => {
          const f = findings?.[q.key];
          const loading = suggest.isPending && asked === q.key;
          return (
            <button
              key={q.key}
              type="button"
              className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs font-medium text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50 ${f ? "border-destructive/50 bg-destructive/10" : "border-border bg-background"}`}
              aria-label={`Analisar com a IA: ${q.label}`}
              title="Ver o que a IA encontrou e receber uma sugestão de devolutiva"
              disabled={suggest.isPending}
              onClick={() => suggest.mutate(q.key)}
            >
              {loading ? <Loader2 className="size-3.5 animate-spin text-primary" /> : <Wand2 className="size-3.5 text-primary" />}
              {q.label}
              {f && (
                <span
                  className="rounded-full bg-destructive px-1.5 text-[11px] font-semibold leading-4 text-destructive-foreground"
                  aria-label={`${f.count} ${f.count === 1 ? "ocorrência encontrada" : "ocorrências encontradas"} pela IA`}
                >
                  {f.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {askedNote && (
        <div className="space-y-3 rounded-md border border-primary/30 bg-background p-3 text-sm" aria-live="polite">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
            <p className="min-w-0 font-medium text-foreground">
              <Wand2 className="mr-1.5 inline size-4 text-primary" />
              Sugestão da IA: {askedNote.label}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-2"
              aria-label="Fechar sugestão"
              onClick={() => {
                setAsked(null);
                setFix(null);
              }}
            >
              <X />
            </Button>
          </div>
          {!fix ? (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> A IA está lendo o banner…
            </p>
          ) : !fix.found ? (
            <p className="text-muted-foreground">
              A IA procurou e não encontrou esse erro neste banner. Confira no arquivo antes de apontar.
            </p>
          ) : (
            <>
              {fix.occurrences.length > 0 && (
                <div>
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">O que a IA encontrou neste banner</p>
                  <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                    {fix.occurrences.map((o, i) => (
                      <li key={i}>
                        {o.section && <strong className="text-foreground">{o.section}: </strong>}
                        {o.detail}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {fix.note && (
                <div className="rounded-md border border-border bg-muted/40 p-2.5">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Texto sugerido para a devolutiva</p>
                  <p className="text-foreground">{fix.note}</p>
                </div>
              )}
              {fix.rewrites.map((r, i) => (
                <div key={i} className="space-y-1.5 rounded-md bg-muted p-2.5">
                  <p className="text-xs font-medium text-muted-foreground">Exemplo de reescrita{r.section ? ` · ${r.section}` : ""}</p>
                  <p className="text-muted-foreground line-through decoration-destructive/60">{r.before}</p>
                  <p className="text-foreground">{r.after}</p>
                  <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={() => onAdd(rewriteNote(r))}>
                    Inserir só este exemplo
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onAdd(fixNote(fix));
                  setAsked(null);
                  setFix(null);
                }}
              >
                <Sparkles /> Inserir texto na devolutiva
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ReviewForm({
  groupId,
  project,
  existing,
  notes,
  onNotes: setNotes,
  onDone,
  findings,
}: {
  groupId: string;
  project: ProjectBanner;
  existing: Review | null;
  /** What the AI diagnosis of the current file found per quick note; null without a diagnosis of this file. */
  findings: Partial<Record<QuickKey, QuickFinding>> | null;
  /** The text lives in the panel, so quick notes and AI findings can be added from outside the form. */
  notes: string;
  onNotes: (next: string) => void;
  onDone?: () => void;
}) {
  const qc = useQueryClient();
  const [due, setDue] = useState(existing ? format(new Date(existing.resubmit_due_at), "yyyy-MM-dd'T'HH:mm") : defaultDue());
  const [file, setFile] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const save = useMutation({
    mutationFn: async () => {
      const dueAt = new Date(due);
      if (Number.isNaN(dueAt.getTime())) throw new Error("Escolha a data e a hora limite do reenvio.");
      if (!notes.trim() && !file && !existing?.annotated_file_path) throw new Error("Escreva as observações ou envie o banner corrigido.");
      let annotated: { annotated_file_path: string; annotated_file_name: string } | null = null;
      if (file) {
        const problem = bannerFileProblem(file);
        if (problem) throw new Error(problem);
        const path = `${groupId}/review-${Date.now()}-${safeFileName(file.name)}`;
        const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
        if (up.error) throw up.error;
        annotated = { annotated_file_path: path, annotated_file_name: file.name };
      }
      const fields = { notes: notes.trim(), resubmit_due_at: dueAt.toISOString(), ...(annotated ?? {}) };
      if (existing) {
        const { error } = await supabase.from("banner_reviews").update(fields).eq("id", existing.id);
        if (error) throw error;
        if (annotated && existing.annotated_file_path) await supabase.storage.from(BUCKET).remove([existing.annotated_file_path]);
      } else {
        const { error } = await supabase
          .from("banner_reviews")
          .insert({ ...fields, project_id: project.id, group_id: groupId });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(existing ? "Devolutiva atualizada" : "Devolutiva enviada ao grupo");
      setFile(null);
      refreshBanner(qc, groupId);
      onDone?.();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4 rounded-lg border border-border bg-muted/40 p-4">
      <div className="space-y-2">
        <Label htmlFor={`notes-${existing?.id ?? "new"}`}>Observações para o grupo</Label>
        <Textarea
          id={`notes-${existing?.id ?? "new"}`}
          rows={5}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ex.: Incluam a 3ª referência, aumentem a fonte dos Resultados e revisem o gráfico…"
        />
        <QuickNotes groupId={groupId} findings={findings} onAdd={(text) => setNotes(appendNote(notes, text))} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Banner corrigido e anotado (opcional)</Label>
          <input
            ref={input}
            type="file"
            accept="application/pdf,image/png,image/jpeg"
            className="hidden"
            aria-label="Banner corrigido"
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              e.target.value = "";
            }}
          />
          <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
            <FileUp /> {file ? file.name : existing?.annotated_file_path ? "Trocar arquivo corrigido" : "Escolher arquivo"}
          </Button>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`due-${existing?.id ?? "new"}`}>Data e hora limite do reenvio</Label>
          <Input id={`due-${existing?.id ?? "new"}`} type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
        </div>
      </div>
      <Button onClick={() => save.mutate()} disabled={save.isPending}>
        {save.isPending ? <Loader2 className="animate-spin" /> : <Send />} {existing ? "Salvar devolutiva" : "Enviar devolutiva ao grupo"}
      </Button>
    </div>
  );
}

type Comparison = Database["public"]["Tables"]["banner_comparisons"]["Row"];
const asList = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x.trim()) : []);

function ComparisonList({ title, items, tone }: { title: string; items: string[]; tone: "neutral" | "success" | "warning" }) {
  if (items.length === 0) return null;
  const style = tone === "success" ? "border-success/40 bg-success/10" : tone === "warning" ? "border-warning/50 bg-warning/10" : "border-border bg-muted/40";
  return (
    <div className={`rounded-md border p-3 ${style}`}>
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-foreground">
        {items.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

/** Teacher: AI side-by-side of version N and N+1 for one answered feedback round. */
function BannerComparisonBlock({ groupId, review, comparison }: { groupId: string; review: Review; comparison: Comparison | undefined }) {
  const qc = useQueryClient();
  const fn = useServerFn(compareBannerVersions);
  const run = useMutation({
    mutationFn: () => fn({ data: { reviewId: review.id } }),
    onSuccess: () => {
      toast.success("Comparação pronta");
      qc.invalidateQueries({ queryKey: ["banner", "comparisons", groupId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const v1 = review.round;
  const v2 = review.round + 1;
  return (
    <div className="space-y-3 border-t border-border pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-medium text-foreground">
          <GitCompare className="size-4 text-primary" /> Comparação da IA: versão {v1} × versão {v2}
        </p>
        <Button size="sm" variant="secondary" onClick={() => run.mutate()} disabled={run.isPending}>
          {run.isPending ? <Loader2 className="animate-spin" /> : comparison ? <RefreshCw /> : <Sparkles />}{" "}
          {comparison ? "Refazer comparação" : "Comparar as versões"}
        </Button>
      </div>
      {run.isPending && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> A IA está lendo as duas versões. Leva cerca de 1 minuto.
        </p>
      )}
      {comparison ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={comparison.change_percent < 10 ? "destructive" : "secondary"}>
              Mudou cerca de {comparison.change_percent}%
            </Badge>
            {comparison.response_matches === false && <Badge variant="warning">A resposta do grupo não bate com o banner</Badge>}
            {comparison.response_matches === true && <Badge variant="success">A resposta do grupo bate com o banner</Badge>}
            <span className="text-xs text-muted-foreground">{fmtDateTime(comparison.created_at)}</span>
          </div>
          {comparison.summary && <p className="text-sm text-foreground">{comparison.summary}</p>}
          <ComparisonList title="O que mudou" items={asList(comparison.changed)} tone="neutral" />
          <ComparisonList title="O que foi atendido da sua devolutiva" items={asList(comparison.addressed)} tone="success" />
          <ComparisonList title="O que ainda precisa de atenção" items={asList(comparison.pending)} tone="warning" />
          {comparison.response_note && <p className="text-sm italic text-muted-foreground">{comparison.response_note}</p>}
        </div>
      ) : (
        !run.isPending && (
          <p className="text-sm italic text-muted-foreground">
            Ainda sem comparação. Ela é feita sozinha quando o grupo envia a nova versão; se não aparecer, clique em "Comparar as versões".
          </p>
        )
      )}
    </div>
  );
}

/** Teacher side: AI diagnosis with suggested grade, grade validation and the V1 → V2 feedback rounds. */
export function TeacherBannerPanel({
  groupId,
  project,
  perDay,
  grade,
  delivered,
  groupName,
  code,
  members,
}: {
  groupId: string;
  project: ProjectBanner;
  perDay: number;
  grade: { score: number | string; feedback: string | null; is_reference_ten: boolean } | null;
  delivered: boolean;
  groupName: string;
  code: string | null;
  members: NoticeMember[];
}) {
  const qc = useQueryClient();
  const me = useQuery(meQuery);
  const teacherName = me.data?.name?.trim().split(/\s+/)[0] || "Pâmela";
  const [notes, setNotes] = useState("");
  const [split, setSplit] = useState(false);
  const approval = project.banner_print_approvals ?? null;
  const diagnoses = useQuery(bannerDiagnosesQuery(groupId));
  const comparisons = useQuery(bannerComparisonsQuery(groupId));
  const reviews = [...(project.banner_reviews ?? [])].sort(byRoundDesc);
  const open = reviews.find((r) => !r.resubmitted_at) ?? null;
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const latest = diagnoses.data?.[0];
  const older = (diagnoses.data ?? []).slice(1);
  const stale = !!latest && latest.file_path !== project.banner_file_path;
  const version = reviews.filter((r) => r.resubmitted_at).length + 1;
  const findings = latest && !stale ? quickFindings(parseBannerFeedback(latest.feedback)) : null;
  // Marks belong to the file the AI read; on a newer file they would point to the wrong places.
  const postIts = useMemo(() => postItsOf(project, project.banner_file_path), [project]);
  const marks = useMemo(() => {
    const all = allMarks(latest && !stale ? parseBannerFeedback(latest.feedback).annotations : [], postIts);
    return all.length > 0 ? all : undefined;
  }, [latest, stale, postIts]);

  const addPostIt = useMutation({
    mutationFn: async (p: { x: number; y: number; note: string }) => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || !project.banner_file_path) throw new Error("O grupo ainda não enviou o arquivo do banner.");
      // The server fills group, author and file itself; these values only satisfy the required columns.
      const { error } = await supabase.from("banner_post_its").insert({
        project_id: project.id,
        group_id: groupId,
        created_by: auth.user.id,
        file_path: project.banner_file_path,
        ...p,
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["group", groupId] });
    },
    onSuccess: () => toast.success("Post-it colado no banner"),
    onError: (e: Error) => toast.error(e.message),
  });
  const removePostIt = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("banner_post_its").delete().eq("id", id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["group", groupId] });
    },
    onSuccess: () => toast.success("Post-it removido"),
    onError: (e: Error) => toast.error(e.message),
  });

  const validate = useMutation({
    mutationFn: async (score: number) => {
      const { error } = await supabase.from("grades").upsert(
        {
          group_id: groupId,
          trimester: 3,
          score,
          feedback: grade?.feedback ?? null,
          is_reference_ten: grade?.is_reference_ten ?? false,
        },
        { onConflict: "group_id,trimester" },
      );
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Nota do banner (3º bimestre) validada");
      qc.invalidateQueries({ queryKey: ["group", groupId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (r: Review) => {
      const { error } = await supabase.from("banner_reviews").delete().eq("id", r.id);
      if (error) throw error;
      if (r.annotated_file_path) await supabase.storage.from(BUCKET).remove([r.annotated_file_path]);
    },
    onSuccess: () => {
      toast.success("Devolutiva cancelada");
      refreshBanner(qc, groupId);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const approve = useMutation({
    mutationFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || !project.banner_file_path) throw new Error("O grupo ainda não enviou o arquivo do banner.");
      // The server fills group, teacher, time and file itself; these values only satisfy the required columns.
      const { error } = await supabase.from("banner_print_approvals").insert({
        project_id: project.id,
        group_id: groupId,
        approved_by: auth.user.id,
        file_path: project.banner_file_path,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Banner liberado para a gráfica");
      setCreating(false);
      refreshBanner(qc, groupId);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const withdraw = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("banner_print_approvals").delete().eq("project_id", project.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Liberação retirada. O banner voltou para a correção.");
      refreshBanner(qc, groupId);
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const download = useMutation({
    mutationFn: () => downloadBannerAs(project.banner_file_path!, printFileName(groupName, code, project.banner_file_name)),
    onError: (e: Error) => toast.error(e.message),
  });

  /** Sends one quick note or AI finding into the feedback text, opening the form when it is closed. */
  function addNote(text: string) {
    if (approval) return void toast.error("Este banner já está liberado para a gráfica. Retire a liberação para pedir uma nova versão.");
    if (!project.banner_file_path) return void toast.error("O grupo ainda não enviou o arquivo do banner.");
    let base = notes;
    if (open) {
      if (!editing) {
        base = open.notes ?? "";
        setEditing(true);
      }
    } else if (!creating) {
      setCreating(true);
    }
    const next = appendNote(base, text);
    setNotes(next);
    toast[next === base ? "info" : "success"](next === base ? "Esse apontamento já está na devolutiva." : "Adicionado à devolutiva.");
  }

  useEffect(() => {
    if (!split) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('[role="alertdialog"]')) setSplit(false);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [split]);

  const notices = open
    ? reviewNotices(members, { code, version: open.round + 1, due: fmtDateTime(open.resubmit_due_at), teacherName })
    : [];

  return (
    <div className={split ? "fixed inset-0 z-40 flex flex-col bg-background" : undefined}>
      {split && (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border bg-card px-4 py-2">
          <p className="min-w-0 truncate text-sm font-medium text-foreground">
            Correção do banner · {groupName}
            {code ? ` · ${code}` : ""}
          </p>
          <Button variant="outline" size="sm" onClick={() => setSplit(false)}>
            <X /> Fechar
          </Button>
        </div>
      )}
      <div className={split ? "grid min-h-0 flex-1 grid-rows-[42vh_minmax(0,1fr)] lg:grid-cols-2 lg:grid-rows-1" : undefined}>
        {split && project.banner_file_path && (
          <BannerViewer
            path={project.banner_file_path}
            fileName={project.banner_file_name}
            marks={marks}
            onAddPostIt={(p) => addPostIt.mutateAsync(p)}
            className="min-h-0 border-b border-border lg:border-b-0 lg:border-r"
          />
        )}
        <div className={split ? "min-h-0 overflow-y-auto p-4 md:p-6" : undefined}>
    <div className="space-y-8">
      <section className="space-y-3 rounded-lg border border-border bg-muted/40 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
              Impressão
              {approval ? (
                <Badge variant="success">
                  <Printer className="mr-1 size-3" /> Liberado para a gráfica
                </Badge>
              ) : open ? (
                <Badge variant="warning">Requer ajustes</Badge>
              ) : reviews.length > 0 ? (
                <Badge variant="secondary">Ajustes entregues</Badge>
              ) : null}
            </h3>
            <p className="text-sm text-muted-foreground">
              {approval
                ? `Liberado em ${fmtDateTime(approval.approved_at)}. O arquivo está travado: o grupo não consegue trocar.`
                : !project.banner_file_path
                  ? "O grupo ainda não enviou o arquivo do banner."
                  : !delivered
                    ? "Só dá para liberar depois que o grupo entregar a etapa do banner."
                    : open
                      ? "Há uma devolutiva aguardando a nova versão. Libere depois do reenvio, ou cancele a devolutiva."
                      : "Quando o arquivo estiver pronto para imprimir, libere: ele fica travado e entra no pacote da gráfica."}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {project.banner_file_path && !split && (
              <Button variant="secondary" size="sm" onClick={() => setSplit(true)}>
                <Columns2 /> Corrigir lado a lado
              </Button>
            )}
            {project.banner_file_path && (
              <Button variant="outline" size="sm" onClick={() => download.mutate()} disabled={download.isPending}>
                {download.isPending ? <Loader2 className="animate-spin" /> : <Download />} Baixar para a gráfica
              </Button>
            )}
            {approval ? (
              <Button variant="ghost" size="sm" onClick={() => withdraw.mutate()} disabled={withdraw.isPending}>
                {withdraw.isPending ? <Loader2 className="animate-spin" /> : <Undo2 />} Retirar liberação
              </Button>
            ) : (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" disabled={!project.banner_file_path || !delivered || !!open || approve.isPending}>
                    {approve.isPending ? <Loader2 className="animate-spin" /> : <Printer />} Liberar para a gráfica
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Liberar este banner para a gráfica?</AlertDialogTitle>
                    <AlertDialogDescription>
                      O arquivo atual ({project.banner_file_name ?? "banner"}) fica travado e entra no pacote da gráfica com o nome{" "}
                      {printFileName(groupName, code, project.banner_file_name)}. Você pode retirar a liberação depois.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => approve.mutate()}>Liberar</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>
        {project.banner_file_path && (
          <p className="break-words font-mono text-xs text-muted-foreground">
            Nome para a gráfica: {printFileName(groupName, code, project.banner_file_name)}
          </p>
        )}
      </section>

      {project.banner_file_path && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="flex items-center gap-2 text-lg font-semibold">
                <StickyNote className="size-5 text-primary" /> Seus post-its no banner
              </h3>
              <p className="text-sm text-muted-foreground">
                Abra o banner, toque em <strong>Post-it</strong> e clique no ponto que quer comentar. O grupo vê o post-it sobre o banner e
                no PDF da devolutiva.
              </p>
            </div>
            {!split && (
              <Button variant="outline" size="sm" onClick={() => setSplit(true)}>
                <StickyNote /> Colar post-it no banner
              </Button>
            )}
          </div>
          {postIts.length === 0 ? (
            <p className="text-sm italic text-muted-foreground">Nenhum post-it nesta versão do banner.</p>
          ) : (
            <ul className="space-y-2">
              {(marks ?? [])
                .filter((m) => m.author && m.id)
                .map((m) => (
                  <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-lg border border-highlight bg-highlight/20 p-3 text-sm">
                    <p className="min-w-0 break-words text-foreground">
                      <strong>{m.n}.</strong> {m.note}
                    </p>
                    <div className="flex shrink-0 gap-1">
                      <Button variant="outline" size="sm" onClick={() => addNote(m.note)}>
                        Usar na devolutiva
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remover o post-it ${m.n}`}
                        disabled={removePostIt.isPending}
                        onClick={() => removePostIt.mutate(m.id!)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </li>
                ))}
            </ul>
          )}
        </section>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Diagnóstico da IA</h3>
            <p className="text-sm text-muted-foreground">
              Matriz 3,5 / 2,5 / 2,0 / 2,0. É só uma sugestão: a nota que vale é a que você valida ou digita. O grupo não vê os números.
            </p>
          </div>
          <DiagnoseButton
            groupId={groupId}
            hasFile={!!project.banner_file_path}
            label={latest && !stale ? "Refazer diagnóstico" : `Diagnosticar versão ${version}`}
          />
        </div>
        <DiagnosisRunning groupId={groupId} />
        {stale && <p className="text-sm text-muted-foreground">O grupo trocou o arquivo depois deste diagnóstico.</p>}
        {diagnoses.isPending ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Carregando…
          </p>
        ) : latest ? (
          <>
            <DiagnosisView
              feedback={parseBannerFeedback(latest.feedback)}
              createdAt={latest.created_at}
              version={latest.version}
              fileName={latest.file_name}
              axes={(Array.isArray(latest.axes) ? latest.axes : []) as unknown as BannerAxisScore[]}
              total={Number(latest.total)}
              onUse={addNote}
              bannerPath={latest.file_path}
              postIts={postItsOf(project, latest.file_path)}
            />
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-muted p-3 text-sm">
              <BannerReportButton
                path={latest.file_path}
                input={{
                  audience: "teacher",
                  groupName,
                  code,
                  version: latest.version,
                  diagnosedAt: fmtDateTime(latest.created_at),
                  fileName: latest.file_name,
                  feedback: parseBannerFeedback(latest.feedback),
                  grade: grade ? Number(grade.score) : null,
                  releasedAt: approval ? fmtDateTime(approval.approved_at) : null,
                  rounds: reportRounds(reviews),
                  postIts: postItsOf(project, latest.file_path),
                }}
              />
              <span>
                Nota do 3º bimestre lançada:{" "}
                <strong>{grade ? formatPoints(Number(grade.score)) : "nenhuma"}</strong>
              </span>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" disabled={validate.isPending}>
                    <CheckCircle2 /> Validar {formatPoints(Number(latest.total))} como nota do banner
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Validar a nota sugerida?</AlertDialogTitle>
                    <AlertDialogDescription>
                      A nota do 3º bimestre do grupo passa a ser {formatPoints(Number(latest.total))}
                      {grade ? ` (hoje: ${formatPoints(Number(grade.score))})` : ""}. Os descontos de atraso continuam sendo aplicados.
                      Você pode mudar depois na aba Notas.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction onClick={() => validate.mutate(Number(latest.total))}>Validar</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
            {older.length > 0 && (
              <ul className="space-y-1 text-sm text-muted-foreground">
                {older.map((d) => (
                  <li key={d.id}>
                    Versão {d.version} · {fmtDateTime(d.created_at)} · sugerida {formatPoints(Number(d.total))}
                    {d.critical && " · atenção crítica"}
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <p className="text-sm italic text-muted-foreground">
            {project.banner_file_path ? "Ainda sem diagnóstico." : "O grupo ainda não enviou o arquivo do banner."}
          </p>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Devolutiva e reenvio</h3>
            <p className="text-sm text-muted-foreground">
              Baixe a versão do grupo, envie o banner anotado e as observações e defina a data e a hora limite. Atraso no reenvio:
              Nota final = Nota bruta − (dias de atraso × {formatPoints(perDay)}).
            </p>
          </div>
          {!open && project.banner_file_path && !creating && !approval && (
            <Button variant="outline" onClick={() => setCreating(true)}>
              <PenLine /> Nova devolutiva da versão {version}
            </Button>
          )}
        </div>
        {!delivered && !open && (
          <p className="text-sm text-muted-foreground">O grupo ainda não entregou a etapa do banner; você já pode mandar uma devolutiva se quiser.</p>
        )}
        {project.banner_file_path && (
          <BannerFileLink path={project.banner_file_path} name={`Versão atual: ${project.banner_file_name ?? "arquivo"}`} />
        )}
        {creating && !open && !approval && (
          <ReviewForm
            groupId={groupId}
            project={project}
            existing={null}
            notes={notes}
            onNotes={setNotes}
            findings={findings}
            onDone={() => {
              setCreating(false);
              setNotes("");
            }}
          />
        )}
        {reviews.length > 0 && (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <ReviewCard key={r.id} review={r} perDay={perDay}>
                {!r.resubmitted_at && (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (!editing) setNotes(r.notes ?? "");
                        setEditing(!editing);
                      }}
                    >
                      <PenLine /> {editing ? "Fechar edição" : "Editar"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => remove.mutate(r)} disabled={remove.isPending}>
                      <Trash2 /> Cancelar devolutiva
                    </Button>
                  </div>
                )}
                {!r.resubmitted_at && editing && (
                  <ReviewForm
                    groupId={groupId}
                    project={project}
                    existing={r}
                    notes={notes}
                    onNotes={setNotes}
                    findings={findings}
                    onDone={() => {
                      setEditing(false);
                      setNotes("");
                    }}
                  />
                )}
                {!r.resubmitted_at && (
                  <div className="space-y-2 rounded-md bg-muted p-3">
                    <p className="text-sm font-medium text-foreground">Avisar a equipe no WhatsApp</p>
                    {notices.length === 0 ? (
                      <p className="text-xs text-muted-foreground">Nenhum integrante deste grupo tem WhatsApp cadastrado.</p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-2">
                          {notices.map((n) => (
                            <Button key={n.phone} asChild size="sm" variant="outline">
                              <a href={waLink(n.phone, n.text)} target="_blank" rel="noopener noreferrer">
                                <MessageCircle /> {n.name}
                              </a>
                            </Button>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Abre o seu WhatsApp com a mensagem pronta (projeto, versão e prazo). É só conferir e enviar.
                        </p>
                      </>
                    )}
                  </div>
                )}
                {r.resubmitted_at && (
                  <BannerComparisonBlock
                    groupId={groupId}
                    review={r}
                    comparison={comparisons.data?.find((c) => c.review_id === r.id)}
                  />
                )}
              </ReviewCard>
            ))}
          </ul>
        )}
      </section>
    </div>
        </div>
      </div>
    </div>
  );
}
