import { createFileRoute } from "@tanstack/react-router";
import { TeacherMonitors } from "@/components/teacher-monitors";
import { teacherRosterQuery } from "@/lib/queries";
import { monitorActivitiesQuery, monitorAssignmentsQuery, myMonitorsQuery } from "@/lib/monitor-queries";

export const Route = createFileRoute("/_authenticated/professora/monitores")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Monitoria de pares — FECITI Flow" },
    { name: "description", content: "Designação de monitores da 3ª série e validação de atividades de tutoria." },
    { property: "og:title", content: "Monitoria de pares — FECITI Flow" },
    { property: "og:description", content: "Equipes, pareceres e recompensas dos monitores sob sua orientação." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(teacherRosterQuery), context.queryClient.ensureQueryData(monitorAssignmentsQuery), context.queryClient.ensureQueryData(monitorActivitiesQuery()), context.queryClient.ensureQueryData(myMonitorsQuery),
  ]),
  component: TeacherMonitors,
});