import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { RewardShop } from "@/components/reward-shop";
import { rewardShopQuery } from "@/lib/reward-queries";

export const Route = createFileRoute("/_authenticated/aluno/lojinha")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Minha lojinha — FECITI Flow" },
    { name: "description", content: "Carteira individual, recompensas e pedidos do aluno no FECITI Flow." },
    { property: "og:title", content: "Minha lojinha — FECITI Flow" },
    { property: "og:description", content: "Troque seus FlowCoins por itens e serviços da professora." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(rewardShopQuery(context.me.id, false)),
  component: StudentShop,
});

function StudentShop() {
  const { me } = Route.useRouteContext();
  return <><Button asChild variant="outline" size="sm" className="mb-6"><Link to="/aluno"><ArrowLeft /> Voltar ao início</Link></Button><PageHeader eyebrow="Sua carteira" title="Lojinha" /><RewardShop userId={me.id} /></>;
}