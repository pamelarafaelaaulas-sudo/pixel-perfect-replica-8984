import { Check, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { phaseMeta } from "@/lib/phases";
import type { PhaseInfo } from "@/lib/penalty";

export function StudentPhaseNavigation({ phases, active, onSelect }: {
  phases: PhaseInfo[];
  active: number;
  onSelect: (phase: number) => void;
}) {
  const index = phases.findIndex((p) => p.phase === active);
  const previous = phases[index - 1];
  const next = phases[index + 1];
  return (
    <nav aria-label="Etapas do projeto" className="mb-5 flex min-w-0 items-center gap-2">
      <Button variant="outline" size="icon" className="shrink-0" aria-label="Etapa anterior" title="Etapa anterior" disabled={!previous} onClick={() => { if (previous) onSelect(previous.phase); }}>
        <ChevronLeft />
      </Button>
      <Select value={String(active)} onValueChange={(value) => onSelect(Number(value))}>
        <SelectTrigger aria-label="Escolher etapa" className="min-w-0 flex-1 bg-background">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {phases.map((p) => (
            <SelectItem key={p.phase} value={String(p.phase)}>
              <span className="flex items-center gap-2">
                {p.state === "delivered" ? <Check className="size-3.5 text-success" /> : p.state === "upcoming" ? <Lock className="size-3.5 text-muted-foreground" /> : null}
                {p.phase}. {phaseMeta(p.phase).name}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="hidden shrink-0 text-xs text-muted-foreground sm:block">{active} / {phases.length}</span>
      <Button variant="outline" size="icon" className="shrink-0" aria-label="Próxima etapa" title="Próxima etapa" disabled={!next} onClick={() => { if (next) onSelect(next.phase); }}>
        <ChevronRight />
      </Button>
    </nav>
  );
}