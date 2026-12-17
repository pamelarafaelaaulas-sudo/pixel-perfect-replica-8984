import { useQuery } from "@tanstack/react-query";
import { Award } from "lucide-react";
import { cn } from "@/lib/utils";
import { classMedalsQuery } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { StudentAvatar } from "@/components/student-avatar";
import { MEDAL_EMOJI, MEDAL_KINDS, MEDAL_LABEL, MEDAL_POINTS, scoreboardRankings, type ScoreboardRow, type MedalKind, type MedalTally } from "@/lib/medals";
import { phaseMeta } from "@/lib/phases";
import { formatPoints } from "@/lib/penalty";

const MEDAL_STYLE: Record<MedalKind, string> = {
  ouro: "border-highlight bg-highlight/25",
  prata: "border-secondary/50 bg-secondary/15",
  bronze: "border-primary/40 bg-primary/10",
  honra: "border-border bg-muted",
};

export function MedalBadge({ kind, label, className }: { kind: MedalKind; label?: string; className?: string }) {
  return (
    <span
      title={MEDAL_LABEL[kind]}
      className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium text-foreground", MEDAL_STYLE[kind], className)}
    >
      <span aria-hidden>{MEDAL_EMOJI[kind]}</span>
      {label ?? MEDAL_LABEL[kind]}
    </span>
  );
}

/** "🥇 2 · 🥈 1 · …" compact counts. */
export function MedalCounts({ tally }: { tally: MedalTally }) {
  if (tally.total === 0) return <span className="text-sm text-muted-foreground">Nenhuma ainda</span>;
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {MEDAL_KINDS.filter((k) => tally[k] > 0).map((k) => (
        <MedalBadge key={k} kind={k} label={`${tally[k]}`} />
      ))}
    </span>
  );
}

export function MedalRules() {
  return (
    <p className="text-sm text-muted-foreground">
      Em cada etapa, as 3 melhores avaliações entre entregas no prazo ganham {MEDAL_EMOJI.ouro} ouro, {MEDAL_EMOJI.prata} prata e{" "}
      {MEDAL_EMOJI.bronze} bronze. No empate, vale a maior antecedência em relação ao prazo da própria turma. As demais entregas avaliadas no prazo ganham {MEDAL_EMOJI.honra} Honra ao Mérito. O placar é provisório enquanto novas avaliações chegam; entregas sem avaliação aguardam classificação. FlowCoins: ouro{" "}
      {MEDAL_POINTS.ouro}, prata {MEDAL_POINTS.prata}, bronze {MEDAL_POINTS.bronze}, Honra ao Mérito {formatPoints(MEDAL_POINTS.honra)}. Quem
      somar mais FlowCoins no fim do ano ganha um presente da professora!
    </p>
  );
}

/** Student: the group's medals and its position in the class. */
export function StudentMedals({ classId, groupId, groupName }: { classId: string; groupId: string; groupName: string }) {
  const q = useQuery(classMedalsQuery(classId));
  if (q.isError) return <p role="alert" className="text-destructive">Não foi possível carregar as medalhas.</p>;
  if (!q.data) return null;
  const ranking = scoreboardRankings(q.data.rows, classId).groups;
  const mine = ranking.find((r) => r.id === groupId);
  if (!mine) return null;
  return (
    <aside className="card-paper h-fit space-y-3 p-6">
      <h2 className="flex items-center gap-2 text-xl font-semibold">
        <Award className="size-5 text-primary" /> Medalhas · {groupName}
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-display text-3xl font-semibold text-foreground">{formatPoints(mine.tally.points)}</span>
        <span className="text-sm text-muted-foreground">FlowCoins</span>
        {mine.tally.total > 0 && (
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">{mine.position}º lugar na turma</span>
        )}
      </div>
      {mine.medals.length === 0 ? (
        <p className="text-sm text-muted-foreground">Entreguem a próxima etapa dentro do prazo para ganhar a primeira medalha!</p>
      ) : (
        <ul className="space-y-1.5">
          {mine.medals.map((m) => (
            <li key={m.phase} className="flex items-center justify-between gap-2 text-sm">
              <span className="text-foreground">{phaseMeta(m.phase).name}</span>
              <MedalBadge kind={m.kind} />
            </li>
          ))}
        </ul>
      )}
      <MedalRules />
      <MedalScoreboards rows={q.data.rows} classId={classId} groupId={groupId} />
    </aside>
  );
}

export function MedalScoreboards({ rows, classId, groupId }: { rows: ScoreboardRow[]; classId?: string | undefined; groupId?: string | undefined }) {
  const groupIds = [...new Set(rows.map((r) => r.group_id))].sort();
  const { data: members = [] } = useQuery({
    queryKey: ["medals", "avatars", groupIds],
    enabled: groupIds.length > 0,
    queryFn: async () => {
      // RLS keeps peers' identities restricted to the group and its teacher.
      const people: { group_id: string; student_id: string; profiles: { name: string; avatar: unknown } | null }[] = [];
      for (let i = 0; i < groupIds.length; i += 100) {
        let offset = 0;
        while (true) {
          const { data, error } = await supabase.from("group_members").select("group_id, student_id, profiles(name, avatar)").in("group_id", groupIds.slice(i, i + 100)).order("id").range(offset, offset + 299);
          if (error) throw error;
          if (!data?.length) break;
          people.push(...data);
          offset += data.length;
        }
      }
      return people;
    },
    staleTime: 30_000,
  });
  const rankings = scoreboardRankings(rows, classId);
  const pools = [...new Set(rankings.classes.map((c) => c.poolKey))];
  return <div className="space-y-6">
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Placar interno · grupos{classId ? " da turma" : " por turma"}</h2>
      {(classId ? [classId] : [...new Set(rows.map((r) => r.class_id))]).map((id) => {
        const groups = scoreboardRankings(rows, id).groups;
        return <div key={id} className="space-y-2">
          {!classId && <h3 className="text-sm font-medium text-muted-foreground">{groups[0]?.className}</h3>}
          <ol className="divide-y divide-border">{groups.map((g) => <li key={g.id} className={cn("flex items-start justify-between gap-3 py-2 text-sm", g.id === groupId && "font-semibold text-primary")}>
            <div className="min-w-0"><span className="break-words">{g.tally.total > 0 ? `${g.position}º` : "—"} · {g.name}</span><div role="group" aria-label={`Avatares dos integrantes de ${g.name}`} className="mt-1 flex flex-wrap gap-1">{members.filter((m) => m.group_id === g.id).map((m) => <StudentAvatar key={m.student_id} avatar={m.profiles?.avatar} name={m.profiles?.name ?? "Aluno"} className="size-7" />)}</div></div>
            <span className="shrink-0">{formatPoints(g.tally.points)} FlowCoins</span>
          </li>)}</ol>
        </div>;
      })}
    </section>
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Liga das Turmas · placar geral</h2>
      {pools.map((pool) => <div key={pool} className="space-y-2">
        {pools.length > 1 && <h3 className="text-sm font-medium text-muted-foreground">{rankings.classes.filter((c) => c.poolKey === pool).map((c) => c.name).join(" · ")}</h3>}
        <ol className="divide-y divide-border">{rankings.classes.filter((c) => c.poolKey === pool).sort((a, b) => a.position - b.position).map((c) => <li key={c.id} className={cn("flex items-start justify-between gap-3 py-2 text-sm", c.id === classId && "font-semibold text-primary")}>
          <span className="min-w-0 break-words">{c.tally.total > 0 ? `${c.position}º` : "—"} · {c.name}</span>
          <span className="shrink-0">{formatPoints(c.tally.points)} FlowCoins</span>
        </li>)}</ol>
      </div>)}
    </section>
  </div>;
}
