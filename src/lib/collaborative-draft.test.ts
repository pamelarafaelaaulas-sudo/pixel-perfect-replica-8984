import { describe, expect, it } from "vitest";
import { acknowledgeDraft, createCollaborativeDraft, editDraft, localAddedCharacters, localDraftFields } from "./collaborative-draft";

describe("local contribution ownership", () => {
  it("peer text is visible but cannot be saved or credited as local", () => {
    const a = editDraft(createCollaborativeDraft({ text: "" }), "text", "Texto da Ana", true);
    const b = editDraft(createCollaborativeDraft({ text: "" }), "text", a.values.text, false);
    expect(b.values.text).toBe("Texto da Ana");
    expect(localDraftFields(b)).toEqual([]);
    expect(localAddedCharacters(b, "text", (v) => v.length)).toBe(0);
    expect(localAddedCharacters(a, "text", (v) => v.length)).toBe(12);
    expect(localDraftFields(acknowledgeDraft(a, a))).toEqual([]);
  });
  it("credits only characters added locally after receiving peer text", () => {
    const b = editDraft(createCollaborativeDraft({ text: "" }), "text", "Texto da Ana", false);
    const edited = editDraft(b, "text", "Texto da Ana e Bia", true);
    expect(localAddedCharacters(edited, "text", (v) => v.length)).toBe(6);
  });
  it("saving another field excludes the peer's field", () => {
    const b = editDraft(createCollaborativeDraft({ text: "", title: "" }), "text", "Texto da Ana", false);
    expect(localDraftFields(editDraft(b, "title", "Título da Bia", true))).toEqual(["title"]);
  });
  it("ignores peer overwrites of unsaved local work", () => {
    const local = editDraft(createCollaborativeDraft({ text: "" }), "text", "Texto da Bia", true);
    expect(editDraft(local, "text", "Texto da Ana", false)).toEqual(local);
  });
  it("keeps edits made during save, without counting the saved text twice", () => {
    const snapshot = editDraft(createCollaborativeDraft({ text: "" }), "text", "Ana", true);
    const later = editDraft(snapshot, "text", "Ana Bia", true);
    const acknowledged = acknowledgeDraft(later, snapshot);
    expect(localDraftFields(acknowledged)).toEqual(["text"]);
    expect(localAddedCharacters(acknowledged, "text", (v) => v.length)).toBe(4);
  });
  it("reverting to the received baseline is not dirty", () => {
    const remote = editDraft(createCollaborativeDraft({ text: "" }), "text", "Ana", false);
    const local = editDraft(remote, "text", "Ana Bia", true);
    expect(localDraftFields(editDraft(local, "text", "Ana", true))).toEqual([]);
  });
});