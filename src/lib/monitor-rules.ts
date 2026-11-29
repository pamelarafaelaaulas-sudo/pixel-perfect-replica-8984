import { z } from "zod";

export const MONITOR_ACTIVITY_KINDS = [
  { value: "mentoria", label: "Sessão de mentoria" },
  { value: "revisao", label: "Revisão inicial ABNT / arquivos" },
  { value: "arguicao", label: "Simulador de arguição oral" },
  { value: "escriba", label: "Registro como escriba" },
  { value: "lembrete", label: "Lembrete amigável de prazo" },
] as const;
export type MonitorActivityKind = typeof MONITOR_ACTIVITY_KINDS[number]["value"];
export function mentorshipReward(kind: string, status: string): number {
  return status === "validada" && ["mentoria", "revisao", "arguicao"].includes(kind) ? 20 : 0;
}
export function canScribe(year: number | null): boolean {
  return year !== null && Number.isInteger(year) && year >= 1 && year <= 5;
}
export function monitorCan(action: string, assigned: boolean): boolean {
  return assigned && ["kanban", "diary", "checkin", "introduction", "references", "review", "reminder", "oral_session"].includes(action);
}
export const monitorTeamsSchema = z.array(z.object({
  id: z.string(), group_id: z.string(), group_name: z.string(), class_name: z.string(),
  elementary_year: z.number().nullable(), title: z.string(), current_phase: z.number(),
}));
export type MonitorTeam = z.infer<typeof monitorTeamsSchema>[number];
export const monitorDetailSchema = z.object({
  introduction: z.string(), references_list: z.string(),
  schedules: z.array(z.object({ phase_number: z.number(), due_date: z.string() })),
  submissions: z.array(z.object({ phase_number: z.number(), submitted_at: z.string() })),
  diary: z.array(z.object({ id: z.string(), entry_date: z.string(), content: z.string(), photo_path: z.string().nullable(), audio_path: z.string().nullable() })),
});