export const NOTEBOOK_CATEGORIES = ["Artigo / Referência", "Vídeo", "Site de pesquisa", "Material / Exemplo"] as const;
export type NotebookKind = "link" | "note";
export type NotebookDraft = { kind: NotebookKind; title: string; url: string; category: string; content: string };

/** Only browser-safe external links; credentials and executable schemes are rejected. */
export function notebookUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (!["https:", "http:"].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function notebookProblem(draft: NotebookDraft): string | null {
  if (!draft.title.trim()) return "Dê um título ao registro.";
  if (draft.title.trim().length > 200) return "O título pode ter até 200 caracteres.";
  if (draft.content.trim().length > 10000) return "A anotação pode ter até 10.000 caracteres.";
  if (draft.kind === "link") {
    if (!notebookUrl(draft.url)) return "Cole um link completo começando com https:// ou http://.";
    if (draft.url.trim().length > 4000) return "O link é muito longo.";
    if (!NOTEBOOK_CATEGORIES.some((category) => category === draft.category)) return "Escolha uma categoria.";
  } else if (!draft.content.trim()) return "Escreva a anotação.";
  return null;
}