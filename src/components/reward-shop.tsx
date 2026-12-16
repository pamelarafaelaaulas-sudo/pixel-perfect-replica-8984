import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Candy, Check, Gift, ImagePlus, PackageCheck, Pencil, Plus, ShoppingBag, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { rewardShopQuery } from "@/lib/reward-queries";
import { StudentAvatar } from "@/components/student-avatar";
import { ACTIVITY_COINS, REWARD_IMAGE_TYPES, canRedeem, orderMonth, physicalRewardLimitReached, rewardImageProblem, rewardPoints } from "@/lib/reward-rules";
import { removeRewardImage, uploadRewardImage } from "@/lib/reward-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

type Item = Database["public"]["Tables"]["reward_items"]["Row"] & { image_url: string | null };

export function RewardShop({ userId, teacher = false }: { userId: string; teacher?: boolean }) {
  const { data } = useSuspenseQuery(rewardShopQuery(userId, teacher));
  const qc = useQueryClient();
  const [month, setMonth] = useState(orderMonth(new Date()));
  const [classFilter, setClassFilter] = useState("");
  const [pendingOnly, setPendingOnly] = useState(false);
  const [teacherFilter, setTeacherFilter] = useState("");
  const [confirm, setConfirm] = useState<Item | null>(null);
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [deleting, setDeleting] = useState<Item | null>(null);
  const selectedTeacher = teacherFilter || data.wallets[0]?.teacher_id || "";
  const wallet = data.wallets.find((w) => w.teacher_id === selectedTeacher);
  const items = data.items.filter((i) => teacher || i.teacher_id === selectedTeacher);
  const physicalLimit = physicalRewardLimitReached(data.orders.filter((o) => o.student_id === userId), new Date());
  const refresh = () => qc.invalidateQueries({ queryKey: ["rewards"] });
  const redeem = useMutation({
    mutationFn: async (id: string) => {
      const result = await supabase.rpc("redeem_reward", { _item_id: id });
      if (result.error) throw result.error;
    },
    onSuccess: async () => { setConfirm(null); await refresh(); toast.success("Pedido confirmado! Entrega na última aula do mês."); },
    onError: (e: Error) => { void refresh(); toast.error(e.message); },
  });
  const deliver = useMutation({
    mutationFn: async (id: string) => {
      const result = await supabase.rpc("deliver_reward", { _order_id: id });
      if (result.error) throw result.error;
    },
    onSuccess: async () => { await refresh(); toast.success("Pedido marcado como entregue."); },
    onError: (e: Error) => toast.error(e.message),
  });
  const toggle = useMutation({
    mutationFn: async (item: Item) => {
      const { error } = await supabase.from("reward_items").update({ active: !item.active }).eq("id", item.id);
      if (error) throw error;
    },
    onSuccess: refresh,
    onError: (e: Error) => toast.error(e.message),
  });
  const remove = useMutation({
    mutationFn: async (item: Item) => {
      const { error } = await supabase.from("reward_items").delete().eq("id", item.id);
      if (error) throw error;
      if (item.image_path) await removeRewardImage(item.image_path);
    },
    onSuccess: async () => { setDeleting(null); await refresh(); toast.success("Item excluído do catálogo."); },
    onError: (e: Error) => toast.error(e.message),
  });
  const classes = [...new Set(data.orders.map((o) => o.class_name))].sort();
  const orders = data.orders.filter((o) => !teacher || ((!classFilter || o.class_name === classFilter) && (pendingOnly ? o.status === "pendente" : orderMonth(o.created_at) === month)));
  const pendingCount = data.orders.filter((o) => o.status === "pendente").length;

  return <div className="space-y-8">
    <div className="flex flex-wrap items-center gap-3 border-y border-border bg-highlight/20 px-4 py-3 text-sm">
      <PackageCheck className="size-5 shrink-0 text-primary" />
      <div>Entrega presencial na última aula de cada mês.<p className="text-muted-foreground">Limite: 1 resgate de item físico por aluno por mês. Serviços não entram no limite.</p><p className="text-muted-foreground">Como ganhar: check-in semanal em dia +{ACTIVITY_COINS.checkin} FlowCoins · página do Diário de Bordo com foto e relato de 4 palavras ou mais +{ACTIVITY_COINS.diario} FlowCoins (1 por dia), para cada integrante da equipe.</p>{!teacher && physicalLimit && <p className="mt-1 font-medium">Seu resgate físico deste mês já foi utilizado.</p>}</div>
    </div>
    {!teacher && <section className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-6">
      <div className="flex items-center gap-4"><StudentAvatar avatar={data.avatars[userId]?.avatar} name={data.avatars[userId]?.name ?? ""} className="size-16" /><div><p className="flex items-center gap-2 text-sm text-muted-foreground"><Wallet className="size-4" /> Seu saldo de FlowCoins</p><p className="mt-2 text-4xl font-semibold text-primary">{rewardPoints(wallet?.balance ?? 0)} <span className="text-lg">FlowCoins</span></p></div></div>
      <div className="flex flex-wrap gap-6 text-sm"><div><p className="text-muted-foreground">Conquistados</p><p className="text-xl font-semibold">{rewardPoints(wallet?.earned ?? 0)}</p></div><div><p className="text-muted-foreground">Usados em resgates</p><p className="text-xl font-semibold">{rewardPoints(wallet?.spent ?? 0)}</p></div></div>
      {data.wallets.length > 1 && <label className="space-y-1 text-sm">Professora<select aria-label="Carteira da professora" className="block max-w-full rounded-md border border-input bg-background p-2" value={selectedTeacher} onChange={(e) => setTeacherFilter(e.target.value)}>{data.wallets.map((w) => <option key={w.teacher_id} value={w.teacher_id}>{w.teacher_name}</option>)}</select></label>}
    </section>}
    <Tabs defaultValue={teacher ? "orders" : "catalog"}>
      <TabsList><TabsTrigger value="catalog"><ShoppingBag className="mr-2 size-4" /> Catálogo</TabsTrigger><TabsTrigger value="orders"><PackageCheck className="mr-2 size-4" /> {teacher ? "Pedidos" : "Meus pedidos"}{teacher && pendingCount > 0 ? ` (${pendingCount})` : ""}</TabsTrigger></TabsList>
      <TabsContent value="catalog" className="mt-6 space-y-5">
        {teacher && <div className="flex items-center justify-between gap-3"><h2 className="text-xl font-semibold">Itens e serviços</h2><Button onClick={() => setEditing("new")}><Plus /> Novo item</Button></div>}
        {items.length === 0 && <div className="py-12 text-center"><Gift className="mx-auto size-10 text-primary" /><h2 className="mt-3 text-xl font-semibold">{teacher ? "Seu catálogo está vazio" : "Novas recompensas em breve"}</h2><p className="mt-2 text-sm text-muted-foreground">{teacher ? "Pirulito, broche, caneta ou um serviço: defina o custo em FlowCoins para publicar." : "A professora ainda não publicou itens nesta loja."}</p></div>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => <article key={item.id} className="flex flex-col rounded-lg border border-border bg-card p-5">
          {item.image_url ? <img src={item.image_url} alt={`Foto de ${item.name}`} loading="lazy" className="mb-4 aspect-[4/3] w-full rounded-md bg-secondary object-cover" /> : <div className="mb-4 flex aspect-[3/1] items-center justify-center rounded-md bg-secondary text-secondary-foreground">{item.name.toLowerCase().includes("pirulito") ? <Candy className="size-10" /> : <Gift className="size-10" />}</div>}
          <div className="flex flex-wrap items-center gap-2"><Badge variant="secondary">{item.category === "serviço" ? "Serviço" : "Objeto"}</Badge>{!item.active && <Badge variant="outline">Pausado</Badge>}</div>
          <h3 className="mt-3 break-words text-xl font-semibold">{item.name}</h3><p className="mt-2 flex-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{item.description}</p>
          <p className="my-4 text-lg font-semibold text-primary">{rewardPoints(item.cost)} FlowCoins</p>
          {teacher ? <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={() => setEditing(item)}><Pencil /> Editar</Button><Button variant="ghost" size="sm" disabled={toggle.isPending} onClick={() => toggle.mutate(item)}>{item.active ? "Pausar" : "Publicar"}</Button><Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" onClick={() => setDeleting(item)}><Trash2 /> Excluir</Button></div> : <Button disabled={redeem.isPending || (item.category === "objeto" && physicalLimit) || !canRedeem(wallet?.balance ?? 0, item.cost)} onClick={() => setConfirm(item)}><ShoppingBag /> {item.category === "objeto" && physicalLimit ? "Limite mensal atingido" : canRedeem(wallet?.balance ?? 0, item.cost) ? "Resgatar" : "Saldo insuficiente"}</Button>}
        </article>)}</div>
      </TabsContent>
      <TabsContent value="orders" className="mt-6 space-y-5">
        {teacher && <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-1"><Label htmlFor="reward-month">Mês dos pedidos</Label><Input id="reward-month" type="month" value={month} disabled={pendingOnly} onChange={(e) => setMonth(e.target.value)} /></div>
          <label className="space-y-1 text-sm">Turma<select aria-label="Filtrar turma" className="block rounded-md border border-input bg-background p-2" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}><option value="">Todas as turmas</option>{classes.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={pendingOnly} onChange={(e) => setPendingOnly(e.target.checked)} /> Todos os pendentes, inclusive meses anteriores</label>
        </div>}
        {orders.length === 0 ? <p className="py-10 text-center text-muted-foreground">Nenhum pedido {teacher ? "neste filtro" : "por enquanto"}.</p> : <div className="divide-y divide-border border-y border-border">{orders.map((o) => <article key={o.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
          <div className="min-w-0 flex-1"><h3 className="break-words text-lg font-semibold">{o.item_name}</h3>{teacher && <p className="flex min-w-0 items-center gap-2 break-words text-sm"><StudentAvatar avatar={data.avatars[o.student_id]?.avatar} name={o.student_name} className="size-7" /><span className="min-w-0">{o.student_name} · {o.class_name}</span></p>}<p className="mt-1 text-sm text-muted-foreground">{rewardPoints(o.cost)} FlowCoins · {new Date(o.created_at).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" })}</p>{o.delivered_at && <p className="mt-1 text-xs text-success">Entregue em {new Date(o.delivered_at).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" })}</p>}</div>
          {teacher && o.status === "pendente" ? <Button variant="outline" disabled={deliver.isPending} onClick={() => deliver.mutate(o.id)}><Check /> Marcar entregue</Button> : <Badge variant={o.status === "entregue" ? "secondary" : "highlight"}>{o.status === "entregue" ? "Entregue" : "Aguardando entrega"}</Badge>}
        </article>)}</div>}
      </TabsContent>
    </Tabs>
    <Dialog open={!!confirm} onOpenChange={(open) => { if (!open && !redeem.isPending) setConfirm(null); }}><DialogContent><DialogHeader><DialogTitle>Confirmar resgate</DialogTitle></DialogHeader>{confirm && <>{confirm.image_url && <img src={confirm.image_url} alt={`Foto de ${confirm.name}`} className="max-h-56 w-full rounded-md bg-secondary object-contain" />}<p className="break-words">{confirm.name} · <strong>{rewardPoints(confirm.cost)} FlowCoins</strong></p><p className="text-sm text-muted-foreground">Saldo após o resgate: {rewardPoints((wallet?.balance ?? 0) - confirm.cost)} FlowCoins. Entrega na última aula do mês.</p><DialogFooter><Button variant="outline" disabled={redeem.isPending} onClick={() => setConfirm(null)}>Cancelar</Button><Button disabled={redeem.isPending} onClick={() => redeem.mutate(confirm.id)}>{redeem.isPending ? "Confirmando…" : "Confirmar resgate"}</Button></DialogFooter></>}</DialogContent></Dialog>
    <Dialog open={!!deleting} onOpenChange={(open) => { if (!open && !remove.isPending) setDeleting(null); }}><DialogContent><DialogHeader><DialogTitle>Excluir item da lojinha</DialogTitle></DialogHeader>{deleting && <><p className="break-words">Tem certeza que deseja excluir <strong>{deleting.name}</strong> do catálogo?</p><p className="text-sm text-muted-foreground">Os pedidos já feitos pelos alunos continuam registrados na aba Pedidos.</p><DialogFooter><Button variant="outline" disabled={remove.isPending} onClick={() => setDeleting(null)}>Cancelar</Button><Button variant="destructive" disabled={remove.isPending} onClick={() => remove.mutate(deleting)}>{remove.isPending ? "Excluindo…" : "Excluir item"}</Button></DialogFooter></>}</DialogContent></Dialog>
    {editing && <ItemEditor userId={userId} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />}
  </div>;
}

function ItemEditor({ userId, item, onClose, onSaved }: { userId: string; item: Item | null; onClose: () => void; onSaved: () => Promise<unknown> }) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [removed, setRemoved] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!photo) { setPreview(null); return; }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);
  const shown = preview ?? (removed ? null : item?.image_url ?? null);
  function pick(file: File | undefined) {
    if (!file) return;
    const problem = rewardImageProblem(file);
    if (problem) { toast.error(problem); return; }
    setPhoto(file); setRemoved(false);
  }
  const save = useMutation({
    mutationFn: async (values: { name: string; description: string; cost: number; category: string }) => {
      if (!canRedeem(values.cost, values.cost)) throw new Error("Informe um custo em FlowCoins maior que zero.");
      const old = item?.image_path ?? null;
      const uploaded = photo ? await uploadRewardImage(userId, photo) : null;
      const image_path = uploaded ?? (removed ? null : old);
      const row = { ...values, image_path };
      const result = item ? await supabase.from("reward_items").update(row).eq("id", item.id) : await supabase.from("reward_items").insert({ ...row, teacher_id: userId });
      if (result.error) { if (uploaded) await removeRewardImage(uploaded); throw result.error; }
      if (old && old !== image_path) await removeRewardImage(old);
    },
    onSuccess: async () => { await onSaved(); onClose(); toast.success("Item salvo no catálogo."); },
    onError: (e: Error) => toast.error(e.message),
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    save.mutate({ name: String(f.get("name")).trim(), description: String(f.get("description")).trim(), cost: Number(String(f.get("cost")).replace(",", ".")), category: String(f.get("category")) });
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !save.isPending) onClose(); }}><DialogContent><form onSubmit={submit} className="space-y-4"><DialogHeader><DialogTitle>{item ? "Editar item" : "Novo item"}</DialogTitle></DialogHeader><div className="space-y-1"><Label htmlFor="reward-name">Nome</Label><Input id="reward-name" name="name" defaultValue={item?.name ?? ""} placeholder="Ex.: Pirulito" required maxLength={100} /></div><div className="space-y-1"><Label htmlFor="reward-description">Descrição</Label><Textarea id="reward-description" name="description" defaultValue={item?.description ?? ""} /></div><div className="space-y-2"><Label htmlFor="reward-photo">Foto real do produto (opcional)</Label>{shown && <img src={shown} alt="Prévia da foto do produto" className="max-h-48 w-full rounded-md border border-border bg-secondary object-contain" />}<div className="flex flex-wrap items-center gap-2"><Button asChild variant="outline" size="sm" type="button"><label htmlFor="reward-photo" className="cursor-pointer"><ImagePlus /> {shown ? "Trocar foto" : "Escolher foto"}</label></Button>{shown && <Button variant="ghost" size="sm" type="button" onClick={() => { setPhoto(null); setRemoved(true); }}><Trash2 /> Remover foto</Button>}</div><input id="reward-photo" type="file" accept={REWARD_IMAGE_TYPES.join(",")} className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} /><p className="text-xs text-muted-foreground">JPG, PNG ou WEBP. Sem foto, o item aparece com o desenho padrão.</p></div><div className="grid grid-cols-2 gap-4"><div className="space-y-1"><Label htmlFor="reward-cost">Custo em FlowCoins</Label><Input id="reward-cost" name="cost" inputMode="decimal" defaultValue={item ? rewardPoints(item.cost) : ""} required /></div><div className="space-y-1"><Label htmlFor="reward-category">Tipo</Label><select id="reward-category" name="category" defaultValue={item?.category ?? "objeto"} className="h-10 w-full rounded-md border border-input bg-background px-2"><option value="objeto">Objeto</option><option value="serviço">Serviço</option></select></div></div><DialogFooter><Button variant="outline" type="button" disabled={save.isPending} onClick={onClose}>Cancelar</Button><Button disabled={save.isPending}>{save.isPending ? "Salvando…" : "Salvar item"}</Button></DialogFooter></form></DialogContent></Dialog>;
}