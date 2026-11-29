import { createFileRoute, redirect } from "@tanstack/react-router";
import { MonitorWorkspace } from "@/components/monitor-workspace";
import { monitorWorkspaceQuery } from "@/lib/monitor-queries";

export const Route = createFileRoute("/_authenticated/monitor")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Minhas tutorias — FECITI Flow" },
    { name: "description", content: "Acompanhamento das equipes designadas para a monitoria de pares da 3ª série." },
    { property: "og:title", content: "Minhas tutorias — FECITI Flow" },
    { property: "og:description", content: "Etapas, diário e revisão inicial das equipes sob tutoria." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  beforeLoad: ({ context }) => { if (!context.me.isMonitor) throw redirect({ to: "/painel", replace: true }); },
  loader: ({ context }) => context.queryClient.ensureQueryData(monitorWorkspaceQuery),
  component: MonitorWorkspace,
});