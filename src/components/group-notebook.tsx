import { useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { BookOpenText, Copy, ExternalLink, Link2, Loader2, Pencil, Plus, Save, StickyNote, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { groupNotebookQuery } from "@/lib/notebook-queries";
import { NOTEBOOK_CATEGORIES, notebookProblem, notebookUrl, type NotebookDraft, type NotebookKind } from "@/lib/notebook";
import { fmtDateTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type Entry = Database["public"]["Tables"]["group_notebook_entries"]["Row"];
type Member = { student_id: string; profiles: { name: string } | null };
type Editing = { id: string | null; version: number; draft: NotebookDraft; original: NotebookDraft };
const blank = (kind: NotebookKind): NotebookDraft => ({ kind, title: "", url: "", category: NOTEBOOK_CATEGORIES[0], content: "" });

export function GroupNotebook({ groupId, members, editable = false }: { groupId: string; members: Member[]; editable?: boolean }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<NotebookKind>("link");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [removing, setRemoving] = useState<Entry | null>(null);
  const { data: entries, isFetching } = useSuspenseQuery({ ...groupNotebookQuery(groupId), refetchInterval: open ? 15000 : false });
  const qc = useQueryClient();
  const dirty = editing && JSON.stringify(editing.draft) !== JSON.stringify(editing.original);
  const mayDiscard = () => !dirty || window.confirm("Descartar as alterações que ainda não foram salvas no caderno?");
  const refresh = () => qc.invalidateQueries({ queryKey: groupNotebookQuery(groupId).queryKey });
  const save = useMutation({
    mutationFn: async (snapshot: Editing) => {
      const problem = notebookProblem(snapshot.draft);
      if (problem) throw new Error(problem);
      const { draft } = snapshot;
      const patch = { title: draft.title.trim(), url: draft.kind === "link" ? notebookUrl(draft.url) : null, category: draft.kind === "link" ? draft.category : null, content: draft.content.trim() };
      if (snapshot.id) {
        const { data, error } = await supabase.from("group_notebook_entries").update(patch).eq("id", snapshot.id).eq("group_id", groupId).eq("version", snapshot.version).select("id");
        if (error) throw new Error(error.message);
        if (!data?.length) {
          await refresh();
          throw new Error("Este registro foi alterado ou excluído por outro integrante. Seu rascunho foi mantido; copie-o antes de abrir a versão atual.");
        }
      } else {
        const { error } = await supabase.from("group_notebook_entries").insert({ ...patch, group_id: groupId, kind: draft.kind });
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: async () => { setEditing(null); await refresh(); toast.success("Registro salvo no caderno"); },
    onError: (error: Error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: async (entry: Entry) => {
      const { data, error } = await supabase.from("group_notebook_entries").delete().eq("id", entry.id).eq("group_id", groupId).eq("version", entry.version).select("id");
      if (error) throw new Error(error.message);
      if (!data?.length) throw new Error("O registro mudou. Atualize o caderno antes de excluir.");
    },
    onSuccess: async () => { setRemoving(null); await refresh(); toast.success("Registro excluído"); },
    onError: (error: Error) => { setRemoving(null); void refresh(); toast.error(error.message); },
  });
  function start(entry?: Entry) {
    if (!mayDiscard()) return;
    const draft: NotebookDraft = entry ? { kind: entry.kind === "link" ? "link" : "note", title: entry.title, url: entry.url ?? "", category: entry.category ?? NOTEBOOK_CATEGORIES[0], content: entry.content } : blank(tab);
    setEditing({ id: entry?.id ?? null, version: entry?.version ?? 1, draft, original: draft });
  }
  function change(field: keyof NotebookDraft, value: string) {
    setEditing((current) => current ? { ...current, draft: { ...current.draft, [field]: value } } : null);
  }
  const nameOf = (id: string) => members.find((member) => member.student_id === id)?.profiles?.name ?? "Ex-integrante";
  const visible = entries.filter((entry) => entry.kind === tab);
  const busy = save.isPending || remove.isPending;

  return <>
    <Sheet open={open} onOpenChange={(next) => { if (busy) return; if (next || mayDiscard()) { setOpen(next); if (!next) setEditing(null); } }}>
      <SheetTrigger asChild><Button variant="outline"><BookOpenText /> Caderno do grupo</Button></SheetTrigger>
      <SheetContent className="flex h-dvh w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="shrink-0 border-b border-border bg-secondary/40 px-6 py-5 pr-12 text-left">
          <SheetTitle className="flex items-center gap-2"><BookOpenText className="size-5 text-primary" /> Caderno do grupo</SheetTitle>
          <SheetDescription>Pesquisa · ideias · dúvidas</SheetDescription>
        </SheetHeader>
        <div className="shrink-0 border-b border-border px-5 py-4">
          <Tabs value={tab} onValueChange={(value) => { if (busy || !mayDiscard()) return; setEditing(null); setTab(value === "link" ? "link" : "note"); }}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="link" className="gap-2"><Link2 className="size-4" /> Links ({entries.filter((entry) => entry.kind === "link").length})</TabsTrigger>
              <TabsTrigger value="note" className="gap-2"><StickyNote className="size-4" /> Anotações ({entries.filter((entry) => entry.kind === "note").length})</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground" role="status">{isFetching ? "Atualizando…" : editable ? "Compartilhado com o grupo" : "Consulta da professora"}</span>
            {editable && !editing && <Button size="sm" onClick={() => start()}><Plus /> {tab === "link" ? "Adicionar link" : "Nova anotação"}</Button>}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
          {editing && <form className="space-y-4 border-b border-border py-5" onSubmit={(event) => { event.preventDefault(); save.mutate(editing); }}>
            <h3 className="font-semibold">{editing.id ? "Editar registro" : tab === "link" ? "Novo link" : "Nova anotação"}</h3>
            <div className="space-y-2"><Label htmlFor="notebook-title">Título</Label><Input id="notebook-title" autoFocus maxLength={200} value={editing.draft.title} onChange={(event) => change("title", event.target.value)} disabled={busy} required /></div>
            {tab === "link" && <>
              <div className="space-y-2"><Label htmlFor="notebook-url">Link</Label><Input id="notebook-url" type="url" placeholder="https://" maxLength={4000} value={editing.draft.url} onChange={(event) => change("url", event.target.value)} disabled={busy} required /></div>
              <div className="space-y-2"><Label htmlFor="notebook-category">Categoria</Label><Select value={editing.draft.category} onValueChange={(value) => change("category", value)} disabled={busy}><SelectTrigger id="notebook-category"><SelectValue /></SelectTrigger><SelectContent>{NOTEBOOK_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent></Select></div>
            </>}
            <div className="space-y-2"><Label htmlFor="notebook-content">{tab === "link" ? "Observações (opcional)" : "Anotação"}</Label><Textarea id="notebook-content" className="min-h-32" value={editing.draft.content} maxLength={10000} onChange={(event) => change("content", event.target.value)} disabled={busy} required={tab === "note"} /></div>
            <div className="flex gap-2"><Button type="submit" disabled={busy}>{save.isPending ? <Loader2 className="animate-spin" /> : <Save />} Salvar no caderno</Button><Button variant="ghost" type="button" disabled={busy} onClick={() => { if (mayDiscard()) setEditing(null); }}>Cancelar</Button></div>
          </form>}
          {!visible.length && !editing && <div className="flex flex-col items-center gap-3 py-14 text-center text-muted-foreground">
            {tab === "link" ? <Link2 className="size-8 text-info" /> : <StickyNote className="size-8 text-primary" />}
            <p>{tab === "link" ? "Nenhum link salvo ainda." : "Nenhuma anotação ainda."}</p>
          </div>}
          <ul className="divide-y divide-border">
            {visible.map((entry) => {
              const safeUrl = notebookUrl(entry.url ?? "");
              return <li key={entry.id} className="space-y-3 py-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {entry.category && <p className="mb-1 text-xs font-medium text-info">{entry.category}</p>}
                    <h3 className="break-words font-semibold">{entry.title}</h3>
                  </div>
                  {editable && <div className="flex shrink-0">
                    <Button variant="ghost" size="icon" title="Editar registro" aria-label={`Editar ${entry.title}`} disabled={busy} onClick={() => start(entry)}><Pencil /></Button>
                    <Button variant="ghost" size="icon" title="Excluir registro" aria-label={`Excluir ${entry.title}`} disabled={busy} onClick={() => setRemoving(entry)}><Trash2 /></Button>
                  </div>}
                </div>
                {entry.content && <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{entry.content}</p>}
                {safeUrl && <div className="flex min-w-0 items-center gap-2">
                  <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="flex min-w-0 flex-1 items-center gap-2 text-sm text-primary hover:underline"><ExternalLink className="size-4 shrink-0" /><span className="truncate">{safeUrl}</span></a>
                  <Button variant="ghost" size="icon" title="Copiar link" aria-label={`Copiar link de ${entry.title}`} onClick={async () => { try { await navigator.clipboard.writeText(safeUrl); toast.success("Link copiado"); } catch { toast.error("Não foi possível copiar o link"); } }}><Copy /></Button>
                </div>}
                <p className="break-words text-xs leading-relaxed text-muted-foreground">Por {nameOf(entry.created_by)} · {fmtDateTime(entry.updated_at)}{entry.updated_by !== entry.created_by && ` · Editado por ${nameOf(entry.updated_by)}`}</p>
              </li>;
            })}
          </ul>
        </div>
      </SheetContent>
    </Sheet>
    <AlertDialog open={!!removing} onOpenChange={(next) => { if (!next && !remove.isPending) setRemoving(null); }}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Excluir registro do caderno?</AlertDialogTitle><AlertDialogDescription>“{removing?.title}” será removido para todos os integrantes.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={remove.isPending}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={remove.isPending} onClick={(event) => { event.preventDefault(); if (removing) remove.mutate(removing); }}>Excluir</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
    </AlertDialog>
  </>;
}