import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RESEARCH_AREAS, formatResearchClassification, parseResearchClassification } from "@/lib/research-classification";

export function ResearchClassificationPicker({ value, onChange, disabled, onFocus, onBlur }: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  onFocus: () => void;
  onBlur: () => void;
}) {
  const [manual, setManual] = useState(false);
  const parsed = parseResearchClassification(value);
  const area = RESEARCH_AREAS.find((a) => a.code === parsed.code);
  const freeText = manual || parsed.custom;
  const selectClass = "h-10 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <div className="space-y-2" onFocus={onFocus} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) onBlur(); }}>
      {freeText ? (
        <>
          <Input id="area_subarea" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} placeholder="Ex.: Ciências Biológicas - Ecologia" />
          <p className="text-xs text-muted-foreground">Seu texto foi preservado. Você também pode escolher na lista oficial.</p>
          <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={() => { setManual(false); onChange(formatResearchClassification(parsed.code)); }}>Escolher na lista do CNPq</Button>
        </>
      ) : (
        <>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <div className="min-w-0 space-y-1">
              <Label htmlFor="area_subarea">Grande Área</Label>
              <select id="area_subarea" className={selectClass} value={parsed.code} disabled={disabled} onChange={(e) => onChange(formatResearchClassification(e.target.value))}>
                <option value="">Selecione a Grande Área</option>
                {RESEARCH_AREAS.map((a) => <option key={a.code} value={a.code}>{a.label}</option>)}
              </select>
            </div>
            <div className="min-w-0 space-y-1">
              <Label htmlFor="research-subarea">Área / Subárea</Label>
              <select id="research-subarea" className={selectClass} value={parsed.choice} disabled={disabled || !area} onChange={(e) => onChange(formatResearchClassification(parsed.code, e.target.value))}>
                <option value="">{area ? "Selecione a Área ou Subárea" : "Escolha a Grande Área primeiro"}</option>
                {area?.areas.map((a) => (
                  <optgroup key={a.label} label={a.label}>
                    <option value={a.label}>{a.label} (área geral)</option>
                    {a.subareas.map((s) => <option key={s} value={`${a.label} / ${s}`}>{s}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Classificação do CNPq. As subáreas estão agrupadas por área. Essa escolha não altera a sigla já definida no código do grupo.</p>
          <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => setManual(true)}>Outra classificação: digitar livremente</Button>
        </>
      )}
      <a className="inline-block text-xs text-primary underline" href="https://estatico.cnpq.br/bi/CNPQ/DadosAbertos/Tabelas/AreaConhecimento/area_conhecimento.csv" target="_blank" rel="noreferrer">Consultar tabela oficial do CNPq</a>
    </div>
  );
}