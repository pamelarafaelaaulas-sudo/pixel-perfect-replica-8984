import { describe, expect, it } from "vitest";
import { notebookProblem, notebookUrl, type NotebookDraft } from "./notebook";

const link: NotebookDraft = { kind: "link", title: "Pesquisa", url: "https://www.scielo.br/scielo.php?script=sci_arttext&pid=123", category: "Artigo / Referência", content: "" };
describe("group notebook", () => {
  it("accepts research links without changing article identity", () => {
    expect(notebookProblem(link)).toBeNull();
    expect(notebookUrl(link.url)).toBe(link.url);
  });
  it("rejects executable links and credentials", () => {
    for (const url of ["javascript:alert(1)", "data:text/html,<script>", "https://user:pass@example.org", "not a link"]) {
      expect(notebookUrl(url)).toBeNull();
      expect(notebookProblem({ ...link, url })).not.toBeNull();
    }
  });
  it("accepts free notes without a URL", () => {
    expect(notebookProblem({ ...link, kind: "note", url: "", content: "Perguntar sobre o experimento." })).toBeNull();
  });
  it("requires content for notes and a title for all entries", () => {
    expect(notebookProblem({ ...link, kind: "note", content: " " })).not.toBeNull();
    expect(notebookProblem({ ...link, title: " " })).not.toBeNull();
  });
});