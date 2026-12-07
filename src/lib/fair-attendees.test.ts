import { describe, it, expect } from "vitest";
import { attendeeProblem, fairAccess, isValidCpf, formatCpf, registrationProgress, termFileProblem } from "./fair-attendees";

const base = { full_name: "Ana Souza", cpf: "529.982.247-25", birth_date: "2000-01-01", shirt_size: "M", whatsapp: "65999998888", guardian_name: "", guardian_phone: "", dietary: "" };

describe("fair attendees", () => {
  it("validates CPF", () => {
    expect(isValidCpf("529.982.247-25")).toBe(true);
    expect(isValidCpf("111.111.111-11")).toBe(false);
    expect(formatCpf("52998224725")).toBe("529.982.247-25");
  });
  it("adult ok without guardian", () => expect(attendeeProblem(base)).toBeNull());
  it("minor needs guardian", () =>
    expect(attendeeProblem({ ...base, birth_date: "2012-05-05" }, new Date("2026-11-06"))).toMatch(/responsável/));
  it("opens the registration only after the teacher approves the group", () => {
    expect(fairAccess(null)).toBe("aguardando");
    expect(fairAccess(undefined)).toBe("aguardando");
    expect(fairAccess("ajustes")).toBe("ajustes");
    expect(fairAccess("recusado")).toBe("recusado");
    expect(fairAccess("aprovado")).toBe("liberado");
  });
  it("accepts the signed term only as PDF or image up to 15 MB", () => {
    expect(termFileProblem({ size: 1000, type: "application/pdf" })).toBeNull();
    expect(termFileProblem({ size: 1000, type: "image/jpeg" })).toBeNull();
    expect(termFileProblem({ size: 1000, type: "application/msword" })).toMatch(/PDF/);
    expect(termFileProblem({ size: 16 * 1024 * 1024, type: "application/pdf" })).toMatch(/15 MB/);
  });
  it("counts a registration as complete only with the signed term", () => {
    expect(registrationProgress([{ image_term_path: "g/t.pdf" }, { image_term_path: null }])).toEqual({ registered: 2, complete: 1, pending: 1 });
  });
});
