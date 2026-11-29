import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/page-header";
import { RewardShop } from "@/components/reward-shop";
import { rewardShopQuery } from "@/lib/reward-queries";

export const Route = createFileRoute("/_authenticated/professora/lojinha")({
  staticData: { sitemap: false },
  head: () => ({ meta: [
    { title: "Lojinha e pedidos — FECITI Flow" },
    { name: "description", content: "Catálogo de recompensas e entregas mensais das turmas no FECITI Flow." },
    { property: "og:title", content: "Lojinha e pedidos — FECITI Flow" },
    { property: "og:description", content: "Gerencie itens, custos em FlowCoins e pedidos dos alunos." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(rewardShopQuery(context.me.id, true)),
  component: TeacherShop,
});

function TeacherShop() {
  const { me } = Route.useRouteContext();
  return <><PageHeader eyebrow="Recompensas das turmas" title="Lojinha" /><RewardShop userId={me.id} teacher /></>;
}