import { useMemo, useState } from "react";
import { ClipboardCopy, Download, Factory } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { downloadBlob } from "@/lib/banner-files";
import {
  MEDAL_EMOJI,
  MEDAL_KINDS,
  factoryMedalName,
  factoryOrder,
  factoryOrderCsv,
  factoryOrderText,
  finalAward,
  scoreboardRankings,
  type FactoryTeam,
  type MedalKind,
  type ScoreboardRow,
} from "@/lib/medals";
import { PHASES } from "@/lib/phases";

/** How many physical medals to order: one per student of each awarded team. */
export function MedalFactoryOrder({
  rows,
  students,
  classId,
}: {
  rows: ScoreboardRow[];
  /** Students in each team today. */
  students: Record<string, number>;
  classId?: string | undefined;
}) {
  const [basis, setBasis] = useState("final");
  const { order, title } = useMemo(() => {
    const shown = rows.filter((r) => !classId || r.class_id === classId);
    const team = (r: { id: string; name: string; className: string }): FactoryTeam => ({ ...r, students: students[r.id] ?? 0 });
    let awards: { team: FactoryTeam; kind: MedalKind }[];
    if (basis === "final") {
      // Each class has its own final podium, the same one of "Placar interno".
      awards = [...new Set(shown.map((r) => r.class_id))].flatMap((id) =>
        scoreboardRankings(rows, id).groups.flatMap((g) => {
          const kind = finalAward(g.position, g.tally);
          return kind ? [{ team: team(g), kind }] : [];
        }),
      );
    } else {
      const phase = Number(basis);
      awards = shown.flatMap((r) => {
        const kind = MEDAL_KINDS.find((k) => k === r.kind);
        return r.phase_number === phase && kind ? [{ team: team({ id: r.group_id, name: r.group_name, className: r.class_name }), kind }] : [];
      });
    }
    const phaseName = PHASES.find((p) => String(p.number) === basis)?.name;
    return { order: factoryOrder(awards), title: basis === "final" ? "Classificação final (pódio de cada turma)" : `Etapa ${basis}: ${phaseName ?? ""}` };
  }, [rows, students, classId, basis]);

  return (
    <section className="card-paper mb-6 space-y-4 p-5">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <Factory className="size-5 text-primary" /> Medalhas físicas para a fábrica
          </h2>
          <p className="text-sm text-muted-foreground">
            Uma medalha para cada aluno das equipes premiadas: duas equipes de 3 alunos em 1º lugar são 6 medalhas de ouro. Equipes
            empatadas dividem a mesma colocação.
          </p>
        </div>
        <div className="space-y-1">
          <Label htmlFor="factory-basis">Premiação</Label>
          <Select value={basis} onValueChange={setBasis}>
            <SelectTrigger id="factory-basis" className="w-full sm:w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="final">Classificação final (pódio de cada turma)</SelectItem>
              {PHASES.map((p) => (
                <SelectItem key={p.number} value={String(p.number)}>
                  Etapa {p.number}: {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {order.total === 0 ? (
        <p className="text-sm italic text-muted-foreground">Nenhuma equipe premiada nesta seleção ainda.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Medalha</th>
                  <th className="px-3 py-2 text-right">Equipes</th>
                  <th className="px-3 py-2 text-right">Medalhas a encomendar</th>
                  <th className="py-2 pl-3">Equipes premiadas (alunos)</th>
                </tr>
              </thead>
              <tbody>
                {order.lines.map((l) => (
                  <tr key={l.kind} className="border-b border-border align-top last:border-0">
                    <td className="py-2 pr-3 font-medium text-foreground">
                      {MEDAL_EMOJI[l.kind]} {factoryMedalName(l.kind)}
                    </td>
                    <td className="px-3 py-2 text-right">{l.teams.length}</td>
                    <td className="px-3 py-2 text-right font-display text-lg font-semibold text-foreground">{l.medals}</td>
                    <td className="py-2 pl-3 text-muted-foreground">
                      {l.teams.length === 0 ? "—" : l.teams.map((t) => `${t.className} · ${t.name} (${t.students})`).join("; ")}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border font-semibold text-foreground">
                  <td className="py-2 pr-3">Total</td>
                  <td />
                  <td className="px-3 py-2 text-right font-display text-lg">{order.total}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                navigator.clipboard.writeText(factoryOrderText(title, order)).then(
                  () => toast.success("Pedido copiado."),
                  () => toast.error("Não foi possível copiar."),
                )
              }
            >
              <ClipboardCopy /> Copiar pedido
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => downloadBlob(new Blob(["\ufeff", factoryOrderCsv(order)], { type: "text/csv;charset=utf-8" }), "pedido-medalhas.csv")}
            >
              <Download /> Baixar planilha
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
