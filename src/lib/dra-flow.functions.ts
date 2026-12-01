import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { draFlowReply, type DraFlowTurn } from "./dra-flow.server";
import { DRA_FLOW_HISTORY, DRA_FLOW_MAX_QUESTION, DRA_FLOW_MODES, clip, coinsMissing, daysUntil, withinDailyLimit } from "./dra-flow";
import { phaseMeta, type Article } from "./phases";

const firstName = (name: string | null | undefined) => (name ?? "").trim().split(/\s+/)[0] || "Aluno";
const dateBr = (d: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "long" }).format(new Date(d));

export const askDraFlow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      groupId: z.string().uuid(),
      mode: z.enum(DRA_FLOW_MODES),
      message: z.string().trim().min(2).max(DRA_FLOW_MAX_QUESTION),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    // Only the group's own students talk to the mentor; the teacher reads through RLS.
    const { data: isMember } = await db.rpc("is_group_member", { _group_id: data.groupId });
    if (!isMember) throw new Error("Só integrantes do grupo podem conversar com a Dra. Flow.");

    const since = new Date(Date.now() - 86_400_000).toISOString();
    const [group, project, me, history, asked] = await Promise.all([
      db.from("groups").select("group_name, classes(name, teacher_id, fair_name, fair_at, banner_size, schedules(phase_number, due_date)), group_members(student_id, profiles(name))").eq("id", data.groupId).maybeSingle(),
      db.from("projects").select("current_phase, theme, guiding_question, title, general_objective, specific_objectives, methodology, introduction, results_discussion, conclusion, references_list, abstract, keywords, scientific_articles, external_fairs").eq("group_id", data.groupId).maybeSingle(),
      db.from("profiles").select("name").eq("id", context.userId).maybeSingle(),
      db.from("group_assistant_messages").select("role, author_id, content, created_at").eq("group_id", data.groupId).order("created_at", { ascending: false }).limit(DRA_FLOW_HISTORY),
      db.from("group_assistant_messages").select("id", { count: "exact", head: true }).eq("group_id", data.groupId).eq("role", "student").gte("created_at", since),
    ]);
    if (group.error || !group.data || project.error || !project.data) throw new Error("Projeto não encontrado.");
    if (!withinDailyLimit(asked.count ?? 0)) throw new Error("O grupo já usou todas as perguntas de hoje para a Dra. Flow. Voltem amanhã!");

    const cls = group.data.classes;
    const p = project.data;
    const stage = phaseMeta(p.current_phase);
    const due = cls?.schedules?.find((s) => s.phase_number === p.current_phase)?.due_date;
    const articles = ((p.scientific_articles ?? []) as unknown as Article[]).slice(0, 10);
    const asker = firstName(me.data?.name);
    const lines: string[] = [
      `Quem perguntou agora: ${asker}`,
      `Grupo: ${group.data.group_name}${cls ? ` · Turma: ${cls.name}` : ""}`,
      `Integrantes: ${(group.data.group_members ?? []).map((m) => firstName(m.profiles?.name)).join(", ")}`,
      `Etapa atual: ${stage.number}. ${stage.name}. O que a professora pede: ${stage.hint}`,
      due ? `Prazo da etapa atual: ${dateBr(due)} (${daysUntil(due)} dia(s) a partir de hoje; número negativo = atrasado)` : "Prazo da etapa atual: ainda não definido pela professora.",
      cls?.fair_at ? `Feira${cls.fair_name ? ` ${cls.fair_name}` : ""}: ${dateBr(cls.fair_at)} (${daysUntil(cls.fair_at)} dia(s))` : "Data da feira: ainda não definida.",
      `Tamanho do banner definido pela professora: ${cls?.banner_size || "90 × 120 cm"}`,
      p.external_fairs?.length ? `Feiras externas de interesse: ${p.external_fairs.join(", ")}` : "",
      "",
      "PROJETO (o que o grupo já salvou):",
    ];
    const fields: [string, string | null][] = [
      ["Tema", p.theme], ["Pergunta norteadora", p.guiding_question], ["Título", p.title], ["Objetivo geral", p.general_objective],
      ["Objetivos específicos", p.specific_objectives], ["Metodologia", p.methodology], ["Introdução", p.introduction],
      ["Resultados e discussão", p.results_discussion], ["Conclusão", p.conclusion], ["Referências", p.references_list],
      ["Resumo", p.abstract], ["Palavras-chave", p.keywords],
    ];
    for (const [label, value] of fields) lines.push(`${label}: ${clip(value, 3500) || "(ainda não escrito)"}`);
    lines.push("", "FONTES CADASTRADAS PELO GRUPO:");
    if (!articles.length) lines.push("(nenhuma ainda)");
    articles.forEach((a, i) => lines.push(`${i + 1}. ${clip(a.authors, 200) || "autor não informado"} (${clip(a.year, 10) || "s.d."}). ${clip(a.title, 300)}${a.abnt_citation ? ` — ABNT: ${clip(a.abnt_citation, 400)}` : ""}`));

    if (data.mode === "suporte" || /lojinha|flowcoin|moeda|resgat/i.test(data.message)) {
      const [wallets, items] = await Promise.all([
        db.rpc("sync_reward_wallets"),
        cls ? db.from("reward_items").select("name, cost").eq("teacher_id", cls.teacher_id).eq("active", true).order("cost").limit(20) : Promise.resolve({ data: [] }),
      ]);
      const balance = Number(wallets.data?.find((w) => w.teacher_id === cls?.teacher_id)?.balance ?? 0);
      lines.push("", `LOJINHA — saldo de ${asker}: ${balance} FlowCoins. Entregas na última aula do mês.`);
      const list = items.data ?? [];
      if (!list.length) lines.push("A professora ainda não cadastrou recompensas.");
      for (const item of list) {
        const missing = coinsMissing(balance, Number(item.cost));
        lines.push(`- ${item.name}: ${Number(item.cost)} FlowCoins (${missing ? `faltam ${missing}` : "já pode resgatar"})`);
      }
    }

    const names = new Map((group.data.group_members ?? []).map((m) => [m.student_id, firstName(m.profiles?.name)]));
    const turns: DraFlowTurn[] = [];
    for (const m of (history.data ?? []).reverse()) {
      if (m.role === "assistant") {
        // The model needs the thread to open with a student message.
        if (turns.length) turns.push({ role: "assistant", content: m.content });
      } else {
        turns.push({ role: "user", content: `${(m.author_id && names.get(m.author_id)) || "Ex-integrante"}: ${m.content}` });
      }
    }
    turns.push({ role: "user", content: `${asker}: ${data.message}` });

    const reply = await draFlowReply(data.mode, lines.filter((l, i) => l || lines[i - 1]).join("\n"), turns);

    // Students have no insert right, so a reply signed by Dra. Flow can only come from here.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = Date.now();
    const { error } = await supabaseAdmin.from("group_assistant_messages").insert([
      { group_id: data.groupId, role: "student", author_id: context.userId, mode: data.mode, content: data.message, created_at: new Date(now).toISOString() },
      { group_id: data.groupId, role: "assistant", author_id: null, mode: data.mode, content: reply, created_at: new Date(now + 1).toISOString() },
    ]);
    if (error) {
      console.error("Failed to save Dra. Flow messages", error);
      throw new Error("Não foi possível salvar a conversa. Tente de novo.");
    }
    return { ok: true };
  });
