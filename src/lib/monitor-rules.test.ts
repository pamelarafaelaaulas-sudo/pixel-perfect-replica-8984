import { describe, it, expect } from "vitest";
import { canScribe, mentorshipReward, monitorCan } from "./monitor-rules";

describe("monitoria", () => {
  it("credita exatamente 20 FlowCoins por sessão validada", () => {
    expect(mentorshipReward("mentoria", "validada")).toBe(20);
    expect(mentorshipReward("arguicao", "validada")).toBe(20);
  });
  it("credita exatamente 20 FlowCoins por revisão validada", () => {
    expect(mentorshipReward("revisao", "validada")).toBe(20);
  });
  it("não recompensa atividade pendente ou devolvida", () => {
    expect(mentorshipReward("mentoria", "pendente")).toBe(0);
    expect(mentorshipReward("revisao", "devolvida")).toBe(0);
    expect(mentorshipReward("lembrete", "validada")).toBe(0);
  });
  it("restringe escriba ao Fundamental I", () => {
    expect(canScribe(1)).toBe(true);
    expect(canScribe(5)).toBe(true);
    expect(canScribe(6)).toBe(false);
    expect(canScribe(null)).toBe(false);
  });
  it("nunca permite notas finais", () => { expect(monitorCan("final_grade", true)).toBe(false); });
  it("nunca permite aprovação de ética ou TCLE", () => {
    expect(monitorCan("approve_ethics", true)).toBe(false);
    expect(monitorCan("approve_tcle", true)).toBe(false);
  });
  it("nunca permite alterar estoque", () => { expect(monitorCan("shop_stock", true)).toBe(false); });
  it("restringe a leitura às equipes designadas", () => {
    expect(monitorCan("diary", false)).toBe(false);
    expect(monitorCan("introduction", true)).toBe(true);
  });
});