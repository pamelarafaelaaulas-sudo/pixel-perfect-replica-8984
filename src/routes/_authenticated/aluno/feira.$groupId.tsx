import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { FairRegistration } from "@/components/fair-registration";
import { groupDetailQuery } from "@/lib/queries";
import { normalizeFairs } from "@/lib/ethics";

const TITLE = "Inscrição em feira externa — FECITI Flow";
const DESCRIPTION = "Dados de cada integrante, termo de imagem assinado e documentos do grupo para a feira externa.";

export const Route = createFileRoute("/_authenticated/aluno/feira/$groupId")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context, params }) => {
    const g = await context.queryClient.ensureQueryData(groupDetailQuery(params.groupId));
    if (!g) throw notFound();
  },
  component: FairPage,
  errorComponent: ({ error }: ErrorComponentProps) => (
    <div role="alert" className="card-paper p-5 text-destructive">
      {error instanceof Error ? error.message : "Não foi possível abrir a inscrição."}
    </div>
  ),
  notFoundComponent: () => <div className="card-paper p-5">Grupo não encontrado.</div>,
});

function FairPage() {
  const { groupId } = Route.useParams();
  const { data: group } = useSuspenseQuery(groupDetailQuery(groupId));
  if (!group) return null;
  const project = group.projects;
  const interest = project?.external_fairs_interest ?? false;
  return (
    <>
      <Link
        to="/aluno/projeto/$groupId"
        params={{ groupId }}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> {group.group_name}
      </Link>
      <PageHeader
        eyebrow="Feira externa"
        title="Inscrição em Feira Externa & Documentação"
        description="Esta área abre quando a professora aprova o grupo para a feira. Cada integrante informa os seus dados e envia o termo de imagem assinado."
      />
      <FairRegistration groupId={groupId} interest={interest} fairs={normalizeFairs(interest, project?.external_fairs ?? [])} />
    </>
  );
}
