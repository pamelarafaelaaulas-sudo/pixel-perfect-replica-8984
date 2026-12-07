import { Output, streamText } from "ai";
import { z } from "zod";
import { GEMINI_OPTIONS, geminiErrorMessage, geminiModel } from "./gemini.server";
import {
  BANNER_AXES,
  bannerTotal,
  clampAxis,
  criticalReasons,
  enforceTemplateRule,
  type BannerAxisScore,
  type BannerFeedback,
} from "./banner-review";
import { boxFromGrid } from "./banner-overlay";
import { QUICK_KEYS, QUICK_NOTES, isQuickKey, type BannerFix, type QuickKey } from "./banner-print";

const axis = z.object({ score: z.number(), comment: z.string() });

const schema = z.object({
  results: axis,
  abnt: axis,
  methodology: axis,
  design: axis,
  summary: z.string(),
  references_found: z.number(),
  sections_missing: z.array(z.string()),
  template_ok: z.boolean(),
  template_leftovers: z.array(z.string()),
  third_person_ok: z.boolean(),
  coherence_aligned: z.boolean(),
  coherence_divergences: z.array(z.string()),
  orphan_citations: z.array(z.string()),
  annotations: z.array(
    z.object({
      severity: z.enum(["critico", "atencao", "destaque"]),
      section: z.string(),
      note: z.string(),
      topic: z.enum(["outro", ...QUICK_KEYS]),
      box: z.array(z.number()),
    }),
  ),
  rewrite_suggestions: z.array(z.string()),
  visual_ideas: z.array(z.string()),
  canva_prompts: z.array(z.string()),
  flowchart_steps: z.array(z.string()),
  banca_questions: z.array(z.object({ question: z.string(), tip: z.string() })),
  title_suggestions: z.array(z.string()),
  resubmission: z
    .object({ change_percent: z.number(), summary: z.string(), fixed: z.array(z.string()), pending: z.array(z.string()) })
    .nullable(),
});

const INSTRUCTIONS = `Você é uma professora, pesquisadora e orientadora de trabalhos científicos do Ensino Fundamental II e Ensino Médio, atuando como avaliadora preliminar por IA para as feiras de ciências regionais FETEC/MS e FECITMS. Escreva tudo em português do Brasil, com linguagem clara, educativa e alinhada às normas ABNT e aos regulamentos dessas feiras.

Você recebe o arquivo do banner enviado pelo grupo e o projeto escrito que o grupo já entregou no FECITI Flow (tema, pergunta norteadora, objetivos, metodologia, resultados, conclusão, referências, resumo). Faça a primeira revisão do banner.

MATRIZ DE AVALIAÇÃO (nota sugerida de 0 a 10; use uma casa decimal; cada eixo tem sua nota máxima):
- results (máx. 3,5): Resultados, discussão e coerência — profundidade da análise, interpretação dos dados comparada com a literatura, tom impessoal (3ª pessoa) e alinhamento com o projeto escrito.
- abnt (máx. 2,5): Normas ABNT e citações — OBRIGATÓRIO no mínimo 3 referências (NBR 6023), formatação correta (sobrenome em caixa alta, ano), nenhuma citação “órfã” (autor citado no texto sem estar nas referências, ou referência que nunca é citada).
- methodology (máx. 2,0): Metodologia e estrutura — passo a passo claro e presença das 6 seções: Introdução, Objetivos, Metodologia, Resultados e Discussão, Conclusão, Referências.
- design (máx. 2,0): Design, modelo e estética — modelo oficial mantido (logo da escola, nome da feira, título, código do projeto, cores, delimitadores) e equilíbrio visual sem “muro de texto”; fontes sem serifa, corpo ≥ 24 pt, títulos ≥ 40 pt; imagens e gráficos legíveis com legendas.
Para cada eixo, dê "score" e "comment" (1 a 2 frases, sem números de nota).

RIGOR — TOLERÂNCIA ZERO PARA CÓPIA DO MODELO (esta regra vale acima de todas as outras):
Os grupos partem de um modelo do Canva que já vem diagramado, com textos de instrução, títulos e objetivos de exemplo, dados fictícios, gráficos e imagens ilustrativos e um código provisório (ex.: "COD.TURMA-001"). Um banner bonito que ainda traz esse conteúdo NÃO é trabalho do grupo. Antes de dar qualquer nota, confira seção por seção se o conteúdo é do grupo e corresponde ao projeto escrito.
- template_leftovers: liste CADA parte que ainda é do modelo (uma por item, dizendo a seção e o que é: "Introdução: ainda é o texto de instrução do modelo", "Resultados: gráfico de exemplo do Canva", "Cabeçalho: código provisório COD.TURMA-001", "Objetivos: texto padrão do modelo"). Lista vazia SOMENTE se todo o banner é conteúdo próprio do grupo. Na dúvida entre conteúdo do grupo e conteúdo do modelo, compare com o projeto escrito: se não bate com o projeto, é do modelo.
- Se template_leftovers tiver qualquer item: results no máximo 0,5; methodology no máximo 0,5; abnt no máximo 0,5; design no máximo 1,0; template_ok = false; coherence_aligned = false; e cada item entra em "annotations" como "critico". Não compense com elogios ao visual: o visual é do modelo, não do grupo.
- Nunca dê nota por diagramação, cores, organização ou estrutura que já vinham prontas no modelo. Só pontue o que o grupo escreveu, produziu ou escolheu.
- Seja exigente em todos os eixos: nota alta só para o que está de fato completo e correto. Seção com texto vago, incompleto ou sem dados próprios recebe menos da metade do eixo. Na dúvida, dê a nota mais baixa.

VERIFICAÇÕES:
- references_found: quantas referências bibliográficas aparecem no banner.
- sections_missing: seções obrigatórias que faltam (lista vazia se todas estão presentes).
- template_ok: false se o cabeçalho oficial parece alterado, removido ou sem o código do projeto.
- third_person_ok: false se há trechos em 1ª pessoa ("nós", "fizemos", "eu").
- coherence_aligned / coherence_divergences: compare o banner com o projeto escrito; aponte objetivos, hipóteses, materiais, métodos ou dados que divergem ou que aparecem só no banner.
- orphan_citations: citações sem referência correspondente, ou referências nunca citadas.

ANOTAÇÕES (como a professora revisando à caneta): 4 a 10 itens em "annotations", cada um com:
- severity "critico" (precisa corrigir antes da impressão: faltam as 3 referências, falta o código, modelo violado, seção ausente, dado incoerente), "atencao" (dicas de tipografia, contraste, excesso de texto, redação) ou "destaque" (o que ficou ótimo);
- section: a seção do banner (ex.: "Cabeçalho", "Resultados e discussão");
- note: a observação, curta e concreta, citando o trecho ou elemento exato do banner (ex.: o autor e o ano da citação, a frase em 1ª pessoa, o gráfico sem legenda);
- topic: o assunto da observação, um destes: ${QUICK_NOTES.map((q) => `"${q.key}" (${q.label.toLowerCase()})`).join(", ")} ou "outro";
- box: onde está, na PRIMEIRA página do banner, o trecho ou elemento de que a observação fala, como [ymin, xmin, ymax, xmax] em uma grade de 0 a 1000 (0,0 = canto superior esquerdo; 1000,1000 = canto inferior direito). Marque só o trecho exato (a frase, a citação, o gráfico, o bloco do cabeçalho), nunca o banner inteiro. Se a observação é sobre algo que FALTA no banner ou você não consegue localizar, use lista vazia [].

MENTORIA:
- summary: 2 a 3 frases com a visão geral, respeitosas e francas. Se o banner ainda é cópia do modelo, diga isso com clareza na primeira frase, sem elogiar o que veio pronto.
- rewrite_suggestions: exatamente 3 sugestões de reescrita acadêmica em 3ª pessoa para a discussão dos resultados.
- visual_ideas: 2 a 4 ideias de recursos visuais (infográfico, mapa mental, gráfico) adequadas à área do trabalho.
- canva_prompts: exatamente 2 prompts detalhados para o grupo gerar elementos visuais no Canva, escritos SEMPRE em português do Brasil (nunca em inglês).
- flowchart_steps: 4 a 8 passos curtos (até 8 palavras cada) da metodologia, em ordem, para um fluxograma.
- banca_questions: exatamente 5 perguntas prováveis dos avaliadores da FETEC/FECITMS sobre ESTE trabalho, cada uma com "tip" dizendo como a equipe deve responder no dia da feira.
- title_suggestions: exatamente 3 opções de título acadêmico que mantêm a essência do trabalho.

REENVIO: se for informada uma versão anterior com a devolutiva da professora, preencha "resubmission" com change_percent (estimativa de 0 a 100 de quanto o banner mudou), summary (o que mudou), fixed (pontos da devolutiva que foram corrigidos) e pending (o que ainda falta corrigir). Se for a primeira versão, use null.

Os alunos lerão tudo, exceto as notas: nunca escreva notas, pontos ou números de avaliação nos textos. Oriente sem reescrever o banner inteiro pelos alunos. Se o arquivo estiver ilegível, diga isso no summary e dê notas baixas.`;

function friendlyError(failure: unknown): Error {
  console.error("Banner diagnosis error", failure);
  const status = (failure as { statusCode?: number } | undefined)?.statusCode;
  if (status === 413) return new Error("A IA não conseguiu ler este arquivo. Exporte o banner em PDF ou PNG menor e tente de novo.");
  return new Error(
    geminiErrorMessage(failure, "Não foi possível gerar o diagnóstico agora.") ??
      "A IA não conseguiu ler este arquivo. Exporte o banner em PDF ou PNG menor e tente de novo.",
  );
}

const clean = (xs: string[], max: number) => xs.map((x) => x.trim()).filter(Boolean).slice(0, max);

export type BannerDiagnosis = { total: number; axes: BannerAxisScore[]; feedback: BannerFeedback; critical: boolean };

export async function generateBannerDiagnosis(args: {
  file: Uint8Array;
  mediaType: string;
  fileName: string;
  projectText: string;
  previous: string | null;
}): Promise<BannerDiagnosis> {
  const model = geminiModel();
  let failure: unknown;
  const result = streamText({
    model,
    system: INSTRUCTIONS,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              `PROJETO ESCRITO DO GRUPO (entregue no FECITI Flow):\n${args.projectText}\n\n` +
              (args.previous
                ? `VERSÃO ANTERIOR E DEVOLUTIVA DA PROFESSORA (este arquivo é um reenvio):\n${args.previous}\n\n`
                : "Esta é a primeira versão do banner.\n\n") +
              "Segue o arquivo do banner.",
          },
          { type: "file", data: args.file, mediaType: args.mediaType, filename: args.fileName },
        ],
      },
    ],
    output: Output.object({ schema }),
    maxRetries: 1,
    providerOptions: GEMINI_OPTIONS,
    onError: ({ error }) => {
      failure = error;
    },
  });

  let out: z.infer<typeof schema>;
  try {
    out = await result.output;
  } catch (e) {
    throw friendlyError(failure ?? e);
  }
  if (failure) throw friendlyError(failure);

  const axes: BannerAxisScore[] = BANNER_AXES.map((a) => ({
    key: a.key,
    label: a.label,
    max: a.max,
    score: clampAxis(a.key, out[a.key].score),
    comment: out[a.key].comment.trim(),
  }));
  const feedback: BannerFeedback = {
    summary: out.summary.trim(),
    axisComments: axes.map((a) => ({ key: a.key, comment: a.comment })),
    referencesFound: Math.max(0, Math.round(out.references_found)),
    sectionsMissing: clean(out.sections_missing, 6),
    templateOk: out.template_ok,
    thirdPersonOk: out.third_person_ok,
    coherence: { aligned: out.coherence_aligned, divergences: clean(out.coherence_divergences, 6) },
    orphanCitations: clean(out.orphan_citations, 8),
    templateLeftovers: [],
    annotations: out.annotations
      .map((a) => ({
        severity: a.severity,
        section: a.section.trim(),
        note: a.note.trim(),
        ...(isQuickKey(a.topic) ? { topic: a.topic } : {}),
        ...(boxFromGrid(a.box) ? { box: boxFromGrid(a.box)! } : {}),
      }))
      .filter((a) => a.note)
      .slice(0, 12),
    rewriteSuggestions: clean(out.rewrite_suggestions, 3),
    visualIdeas: clean(out.visual_ideas, 4),
    canvaPrompts: clean(out.canva_prompts, 2),
    flowchartSteps: clean(out.flowchart_steps, 8),
    bancaQuestions: out.banca_questions
      .map((q) => ({ question: q.question.trim(), tip: q.tip.trim() }))
      .filter((q) => q.question)
      .slice(0, 5),
    titleSuggestions: clean(out.title_suggestions, 3),
    resubmission:
      args.previous && out.resubmission
        ? {
            changePercent: Math.min(100, Math.max(0, Math.round(out.resubmission.change_percent))),
            summary: out.resubmission.summary.trim(),
            fixed: clean(out.resubmission.fixed, 8),
            pending: clean(out.resubmission.pending, 8),
          }
        : null,
  };
  // The lock does not depend on the model being strict: its own remarks about leftover model content cap the grade.
  const strict = enforceTemplateRule(axes, feedback, clean(out.template_leftovers, 8));
  return {
    total: bannerTotal(strict.axes),
    axes: strict.axes,
    feedback: strict.feedback,
    critical: criticalReasons(strict.feedback).length > 0,
  };
}

/* ---------------- V(n) × V(n+1) comparison for the teacher ---------------- */

const comparisonSchema = z.object({
  change_percent: z.number(),
  summary: z.string(),
  changed: z.array(z.string()),
  addressed: z.array(z.string()),
  pending: z.array(z.string()),
  response_matches: z.boolean(),
  response_note: z.string(),
});

const COMPARE_INSTRUCTIONS = `Você é a assistente de uma professora de educação científica que corrige banners para as feiras FETEC/MS e FECITMS. Escreva em português do Brasil, frases curtas e objetivas.

Você recebe: (1) a VERSÃO ANTERIOR do banner, (2) a DEVOLUTIVA da professora sobre essa versão, (3) a RESPOSTA escrita pelo grupo dizendo o que mudou e (4) a NOVA VERSÃO do banner.
Compare as duas versões lado a lado e responda para a professora:
- change_percent: estimativa de 0 a 100 de quanto o banner mudou visualmente e no texto (0 = praticamente igual).
- summary: 1 a 2 frases com a visão geral da mudança.
- changed: lista do que mudou de fato entre as versões (seção + o que mudou). Lista vazia se nada mudou.
- addressed: pontos da devolutiva da professora que foram atendidos na nova versão.
- pending: pontos da devolutiva que NÃO foram atendidos ou ficaram incompletos.
- response_matches: true se o que o grupo escreveu na resposta realmente aparece na nova versão; false se o grupo disse que mudou algo que não mudou.
- response_note: 1 frase explicando o response_matches (ex.: "O grupo disse que incluiu a 3ª referência, mas ela não aparece").
Não dê notas. Seja concreta e cite a seção do banner.`;

export type BannerComparison = {
  change_percent: number;
  summary: string;
  changed: string[];
  addressed: string[];
  pending: string[];
  response_matches: boolean;
  response_note: string;
};

type BannerFile = { data: Uint8Array; mediaType: string; fileName: string };

export async function generateBannerComparison(args: {
  before: BannerFile;
  after: BannerFile;
  teacherNotes: string;
  studentResponse: string;
  round: number;
}): Promise<BannerComparison> {
  let failure: unknown;
  const result = streamText({
    model: geminiModel(),
    system: COMPARE_INSTRUCTIONS,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: `(1) VERSÃO ${args.round} (anterior):` },
          { type: "file", data: args.before.data, mediaType: args.before.mediaType, filename: args.before.fileName },
          {
            type: "text",
            text:
              `(2) DEVOLUTIVA DA PROFESSORA:\n${args.teacherNotes.trim() || "(sem texto; ela pode ter enviado só o banner anotado)"}\n\n` +
              `(3) RESPOSTA DO GRUPO:\n${args.studentResponse.trim() || "(o grupo não escreveu resposta)"}\n\n` +
              `(4) VERSÃO ${args.round + 1} (nova):`,
          },
          { type: "file", data: args.after.data, mediaType: args.after.mediaType, filename: args.after.fileName },
        ],
      },
    ],
    output: Output.object({ schema: comparisonSchema }),
    maxRetries: 1,
    providerOptions: GEMINI_OPTIONS,
    onError: ({ error }) => {
      failure = error;
    },
  });
  let out: z.infer<typeof comparisonSchema>;
  try {
    out = await result.output;
  } catch (e) {
    throw friendlyError(failure ?? e);
  }
  if (failure) throw friendlyError(failure);
  return {
    change_percent: Math.min(100, Math.max(0, Math.round(out.change_percent))),
    summary: out.summary.trim(),
    changed: clean(out.changed, 10),
    addressed: clean(out.addressed, 10),
    pending: clean(out.pending, 10),
    response_matches: out.response_matches,
    response_note: out.response_note.trim(),
  };
}

/* ---------------- Suggestion for one quick note, read from the banner itself ---------------- */

const fixSchema = z.object({
  found: z.boolean(),
  occurrences: z.array(z.object({ section: z.string(), detail: z.string() })),
  note: z.string(),
  rewrites: z.array(z.object({ section: z.string(), before: z.string(), after: z.string() })),
});

const FIX_INSTRUCTIONS = `Você é a assistente de uma professora de educação científica que corrige banners para as feiras FETEC/MS e FECITMS. Escreva em português do Brasil.

Você recebe o banner de um grupo, o projeto escrito que o grupo entregou e UM tipo de erro que a professora quer conferir. Procure SOMENTE esse tipo de erro no banner e responda:
- found: true se o erro realmente aparece no banner; false se você procurou e não encontrou.
- occurrences: até 5 ocorrências concretas, cada uma com "section" (a seção do banner) e "detail" (o que está errado, citando o trecho, o autor e ano, o gráfico ou o elemento exato). Lista vazia se found for false.
- note: a orientação para colar na devolutiva, falando com o grupo ("vocês"), em 2 a 4 frases, dizendo exatamente onde está o problema e o que fazer para corrigir. Vazia se found for false.
- rewrites: só quando o erro é de texto (texto longo, 1ª pessoa, referência fora da ABNT, trecho que diverge do projeto): até 2 exemplos curtos, com "section", "before" (trecho copiado do banner, até 40 palavras) e "after" (o mesmo trecho corrigido ou enxugado, em 3ª pessoa e linguagem científica). Para erros visuais (fonte, contraste, imagem, gráfico, modelo, seção ausente), lista vazia.
Nunca invente trechos que não estão no banner. Não dê notas nem pontos. Mostre o caminho com exemplos, sem reescrever o banner inteiro pelos alunos.`;

const short = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);

/** What to fix, and how, for one quick note in this group's banner. Not saved: the teacher edits it into her own feedback. */
export async function generateBannerFix(args: {
  file: Uint8Array;
  mediaType: string;
  fileName: string;
  projectText: string;
  key: QuickKey;
}): Promise<BannerFix> {
  const quick = QUICK_NOTES.find((q) => q.key === args.key)!;
  let failure: unknown;
  const result = streamText({
    model: geminiModel(),
    system: FIX_INSTRUCTIONS,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text:
              `ERRO A CONFERIR: ${quick.label}.\nOrientação padrão da professora para esse erro: ${quick.text}\n\n` +
              `PROJETO ESCRITO DO GRUPO (entregue no FECITI Flow):\n${args.projectText}\n\nSegue o arquivo do banner.`,
          },
          { type: "file", data: args.file, mediaType: args.mediaType, filename: args.fileName },
        ],
      },
    ],
    output: Output.object({ schema: fixSchema }),
    maxRetries: 1,
    providerOptions: GEMINI_OPTIONS,
    onError: ({ error }) => {
      failure = error;
    },
  });
  let out: z.infer<typeof fixSchema>;
  try {
    out = await result.output;
  } catch (e) {
    throw friendlyError(failure ?? e);
  }
  if (failure) throw friendlyError(failure);

  const occurrences = out.occurrences
    .map((o) => ({ section: short(o.section, 80), detail: short(o.detail, 400) }))
    .filter((o) => o.detail)
    .slice(0, 5);
  const note = short(out.note, 900);
  const found = out.found && (occurrences.length > 0 || !!note);
  return {
    found,
    occurrences: found ? occurrences : [],
    note: found ? note : "",
    rewrites: found
      ? out.rewrites
          .map((r) => ({ section: short(r.section, 80), before: short(r.before, 400), after: short(r.after, 400) }))
          .filter((r) => r.before && r.after)
          .slice(0, 2)
      : [],
  };
}
