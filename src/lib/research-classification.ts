import { RESEARCH_AREAS } from "./research-classification-data";
import { areaLabel } from "./project-code";

export { RESEARCH_AREAS };

export function researchOptions(code: string) {
  return RESEARCH_AREAS.find((a) => a.code === code)?.areas.flatMap((a) => [
    { value: a.label, label: a.label, parent: a.label },
    ...a.subareas.map((s) => ({ value: `${a.label} / ${s}`, label: s, parent: a.label })),
  ]) ?? [];
}

/** Keep historical free text intact; recognize both old labels and official names. */
export function parseResearchClassification(value: string) {
  const text = value.trim();
  for (const a of RESEARCH_AREAS) {
    for (const label of new Set([a.label, areaLabel(a.code)])) {
      if (!label) continue;
      if (text === label) return { code: a.code, choice: "", custom: false };
      if (!text.startsWith(`${label} - `)) continue;
      const rest = text.slice(label.length + 3);
      const options = researchOptions(a.code);
      const found = options.find((o) => o.value === rest) ?? options.find((o) => o.label === rest);
      return { code: a.code, choice: found?.value ?? "", custom: !found };
    }
  }
  return { code: "", choice: "", custom: !!text };
}

export function formatResearchClassification(code: string, choice = "") {
  const area = RESEARCH_AREAS.find((a) => a.code === code);
  if (!area) return "";
  // Selecting a new large area drops the previous area's subarea.
  return researchOptions(code).some((o) => o.value === choice) ? `${area.label} - ${choice}` : area.label;
}