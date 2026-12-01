import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, SendHorizontal } from "lucide-react";
import avatar from "@/assets/dra-flow-avatar.webp.asset.json";
import { askDraFlow } from "@/lib/dra-flow.functions";
import { draFlowQuery } from "@/lib/dra-flow-queries";
import { DRA_FLOW_MAX_QUESTION, DRA_FLOW_SHORTCUTS, type DraFlowMode } from "@/lib/dra-flow";
import { fmtDateTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

type Member = { student_id: string; profiles: { name: string } | null };
type Asking = { mode: DraFlowMode; message: string };

function Avatar({ className }: { className: string }) {
  return <img src={avatar.url} alt="" width={384} height={384} className={`shrink-0 rounded-full object-cover ${className}`} />;
}

/**
 * Dra. Flow: the group's shared science mentor. Students (editable) get a floating button and may ask;
 * the teacher gets a plain button and only reads the conversation.
 */
export function DraFlow({ groupId, members, meId, editable = false, onAnswered }: {
  groupId: string;
  members: Member[];
  meId: string | null;
  editable?: boolean;
  onAnswered?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();
  // Teammates are told live through `onAnswered`; polling is the fallback while the chat is open.
  const { data: messages, isPending } = useQuery({ ...draFlowQuery(groupId), enabled: open, refetchInterval: open ? 15000 : false });
  const send = useServerFn(askDraFlow);
  const ask = useMutation({
    mutationFn: (asking: Asking) => send({ data: { groupId, ...asking } }),
    onMutate: () => setProblem(null),
    onSuccess: async () => {
      setText("");
      await qc.invalidateQueries({ queryKey: draFlowQuery(groupId).queryKey });
      onAnswered?.();
    },
    onError: (error: Error) => setProblem(error.message),
  });
  const count = messages?.length ?? 0;
  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "end" });
  }, [open, count, ask.isPending]);

  const nameOf = (id: string | null) => members.find((m) => m.student_id === id)?.profiles?.name ?? "Ex-integrante";
  const typed = text.trim();
  const submit = () => { if (typed.length >= 2 && !ask.isPending) ask.mutate({ mode: "livre", message: typed }); };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {editable ? (
          <button
            type="button"
            aria-label="Conversar com a Dra. Flow"
            className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-card p-1 text-sm font-medium text-foreground shadow-lg transition-transform hover:scale-105 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring sm:bottom-6 sm:right-6 sm:pr-4 print:hidden"
          >
            <Avatar className="size-12" />
            <span className="hidden sm:inline">Dra. Flow</span>
          </button>
        ) : (
          <Button variant="outline"><Avatar className="size-5" /> Conversa com a Dra. Flow</Button>
        )}
      </SheetTrigger>
      <SheetContent className="flex h-dvh w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="shrink-0 border-b border-border bg-secondary/40 px-5 py-4 pr-12 text-left">
          <div className="flex items-center gap-3">
            <Avatar className="size-12" />
            <div className="min-w-0">
              <SheetTitle>Dra. Flow</SheetTitle>
              <SheetDescription>
                {editable ? "Mentora científica do grupo. A conversa é vista por todos os integrantes e pela professora." : "Conversa do grupo com a mentora (somente leitura)."}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4" role="log" aria-label="Conversa com a Dra. Flow">
          {isPending && <p className="py-10 text-center text-sm text-muted-foreground">Carregando a conversa…</p>}
          {messages && !count && !ask.isPending && (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <Avatar className="size-24" />
              <p className="max-w-xs text-sm text-muted-foreground">
                {editable
                  ? "Oi! Eu ajudo o grupo a pensar, a citar os artigos na ABNT e a treinar para a banca. Não dou resposta pronta: a ideia é de vocês."
                  : "O grupo ainda não conversou com a Dra. Flow."}
              </p>
            </div>
          )}
          <ul className="space-y-4">
            {(messages ?? []).map((m) => {
              const mine = m.role === "student" && m.author_id === meId;
              return m.role === "assistant" ? (
                <li key={m.id} className="flex items-start gap-2" data-testid="dra-flow-answer">
                  <Avatar className="mt-1 size-8" />
                  <div className="min-w-0 max-w-[85%] rounded-2xl rounded-tl-sm bg-secondary px-3.5 py-2.5 text-sm">
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>
                  </div>
                </li>
              ) : (
                <li key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`} data-testid="dra-flow-question">
                  <p className="mb-1 px-1 text-xs text-muted-foreground">{mine ? "Você" : nameOf(m.author_id)} · {fmtDateTime(m.created_at)}</p>
                  <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${mine ? "rounded-tr-sm bg-primary text-primary-foreground" : "rounded-tl-sm border border-border bg-card"}`}>
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>
                  </div>
                </li>
              );
            })}
            {ask.isPending && ask.variables && (
              <>
                <li className="flex flex-col items-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2.5 text-sm text-primary-foreground opacity-80">
                    <p className="whitespace-pre-wrap break-words">{ask.variables.message}</p>
                  </div>
                </li>
                <li className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                  <Avatar className="size-8" /> <Loader2 className="size-4 animate-spin" /> Dra. Flow está pensando…
                </li>
              </>
            )}
          </ul>
          <div ref={end} />
        </div>

        {editable && (
          <div className="shrink-0 space-y-3 border-t border-border bg-card px-4 py-3">
            <div className="flex flex-wrap gap-2">
              {DRA_FLOW_SHORTCUTS.map((s) => (
                <Button key={s.mode} type="button" variant="outline" size="sm" className="h-auto rounded-full py-1.5" disabled={ask.isPending} onClick={() => ask.mutate({ mode: s.mode, message: s.message })}>
                  {s.label}
                </Button>
              ))}
            </div>
            {problem && <p className="text-sm text-destructive" role="alert">{problem}</p>}
            <form className="flex items-end gap-2" onSubmit={(event) => { event.preventDefault(); submit(); }}>
              <Textarea
                aria-label="Sua pergunta para a Dra. Flow"
                placeholder="Escreva sua dúvida ou a resposta para a banca…"
                className="max-h-40 min-h-11 flex-1 resize-none"
                rows={2}
                maxLength={DRA_FLOW_MAX_QUESTION}
                value={text}
                disabled={ask.isPending}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); submit(); } }}
              />
              <Button type="submit" size="icon" aria-label="Enviar pergunta" disabled={ask.isPending || typed.length < 2}>
                {ask.isPending ? <Loader2 className="animate-spin" /> : <SendHorizontal />}
              </Button>
            </form>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
