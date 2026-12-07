import { describe, expect, it } from "vitest";
import { factoryOrder, factoryOrderCsv, factoryOrderText, finalAward, groupMedalRanking, scoreboardRankings, poolMedals, stageMedals, studentMedalRanking, tallyMedals } from "./medals";

const due = "2026-03-10T23:59:00-04:00";
const schedules = [{ phase_number: 1, due_date: due }];
const at = (day: number, hour = 10) => `2026-03-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00-04:00`;

describe("stage medals", () => {
  it("gives podium medals to evaluated on-time groups and honor to the rest", () => {
    const medals = stageMedals(schedules, [
      { group_id: "d", phase_number: 1, quality_score: 8, submitted_at: at(9) },
      { group_id: "a", phase_number: 1, quality_score: 8, submitted_at: at(1) },
      { group_id: "c", phase_number: 1, quality_score: 8, submitted_at: at(5) },
      { group_id: "b", phase_number: 1, quality_score: 8, submitted_at: at(3) },
      { group_id: "e", phase_number: 1, quality_score: 8, submitted_at: at(10, 20) },
    ]);
    expect(medals.map((m) => [m.groupId, m.kind])).toEqual([
      ["a", "ouro"],
      ["b", "prata"],
      ["c", "bronze"],
      ["d", "honra"],
      ["e", "honra"],
    ]);
  });

  it("gives no medal to a late delivery, even if it was among the first three", () => {
    const medals = stageMedals(schedules, [
      { group_id: "late", phase_number: 1, quality_score: 8, submitted_at: at(11) },
      { group_id: "ok", phase_number: 1, quality_score: 8, submitted_at: at(10) },
    ]);
    expect(medals).toEqual([{ groupId: "ok", phase: 1, kind: "ouro", at: at(10) }]);
  });

  it("gives no medal on a stage without a deadline", () => {
    expect(stageMedals([], [{ group_id: "a", phase_number: 1, quality_score: 8, submitted_at: at(1) }])).toEqual([]);
  });
});

describe("competing classes", () => {
  const cls = (id: string, pool: string | null, day: number) => ({
    id,
    name: id,
    medal_pool: pool,
    schedules,
    groups: [{ id: `g-${id}`, name: id, members: [], submissions: [{ phase_number: 1, quality_score: 8, submitted_at: at(day) }] }],
  });
  it("classes with the same pool share one podium", () => {
    const m = poolMedals([cls("A", "Manhã", 2), cls("B", "manhã", 1)]);
    expect(m.map((x) => [x.groupId, x.kind])).toEqual([
      ["g-B", "ouro"],
      ["g-A", "prata"],
    ]);
  });
  it("a class without a pool competes alone", () => {
    const m = poolMedals([cls("A", null, 2), cls("B", null, 1)]);
    expect(m.map((x) => x.kind)).toEqual(["ouro", "ouro"]);
  });
});

describe("medal points and ranking", () => {
  it("counts gold 3, silver 2, bronze 1 and Honra ao Mérito 0,5", () => {
    expect(tallyMedals([{ kind: "ouro" }, { kind: "prata" }, { kind: "bronze" }, { kind: "honra" }]).points).toBe(6.5);
  });

  it("ranks by points and lets ties share the position", () => {
    const medals = [
      { groupId: "a", phase: 1, kind: "ouro" as const, at: "" },
      { groupId: "b", phase: 1, kind: "prata" as const, at: "" },
      { groupId: "c", phase: 1, kind: "prata" as const, at: "" },
    ];
    const r = groupMedalRanking(
      [
        { id: "c", name: "C" },
        { id: "b", name: "B" },
        { id: "a", name: "A" },
        { id: "z", name: "Z" },
      ],
      medals,
    );
    expect(r.map((x) => [x.id, x.position])).toEqual([
      ["a", 1],
      ["b", 2],
      ["c", 2],
      ["z", 4],
    ]);
  });

  it("gives every group member the group's medals", () => {
    const r = studentMedalRanking([
      {
        id: "t",
        name: "1A",
        schedules,
        groups: [
          { id: "g", name: "G", members: [{ id: "s1", name: "Ana" }, { id: "s2", name: "Bia" }], submissions: [{ phase_number: 1, quality_score: 8, submitted_at: at(1) }] },
        ],
      },
    ]);
    expect(r.map((x) => [x.name, x.tally.ouro, x.position])).toEqual([
      ["Ana", 1, 1],
      ["Bia", 1, 1],
    ]);
  });
});


describe("quality competition", () => {
  it("prioritizes quality over absolute submission time", () => {
    const medals = stageMedals(schedules, [
      { group_id: "early", phase_number: 1, submitted_at: at(1), quality_score: 7 },
      { group_id: "best", phase_number: 1, submitted_at: at(9), quality_score: 10 },
    ]);
    expect(medals.map((m) => [m.groupId, m.kind])).toEqual([["best", "ouro"], ["early", "prata"]]);
  });
  it("breaks equal grades by own-deadline advance, not the day of class", () => {
    const medals = stageMedals([], [
      { group_id: "monday", phase_number: 1, submitted_at: "2026-03-02T10:00:00Z", due_date: "2026-03-03T10:00:00Z", quality_score: 9 },
      { group_id: "friday", phase_number: 1, submitted_at: "2026-03-06T10:00:00Z", due_date: "2026-03-09T10:00:00Z", quality_score: 9 },
    ]);
    expect(medals.map((m) => m.groupId)).toEqual(["friday", "monday"]);
  });
  it("leaves unevaluated deliveries pending instead of scoring them zero", () => {
    expect(stageMedals(schedules, [{ group_id: "pending", phase_number: 1, submitted_at: at(1) }])).toEqual([]);
    expect(stageMedals(schedules, [{ group_id: "zero", phase_number: 1, submitted_at: at(1), quality_score: 0 }])[0]?.kind).toBe("ouro");
  });
  it("counts each group's points once and preserves medals when filtering a class", () => {
    const rows = [
      { group_id: "g-a", group_name: "Ana, Bia", class_id: "a", class_name: "A", pool_key: "shared", phase_number: 1, kind: "ouro", submitted_at: at(1) },
      { group_id: "g-b", group_name: "Carlos", class_id: "b", class_name: "B", pool_key: "shared", phase_number: 1, kind: "prata", submitted_at: at(2) },
    ];
    const filtered = scoreboardRankings(rows, "b");
    expect(filtered.groups.map((g) => [g.id, g.tally.points])).toEqual([["g-b", 2]]);
    expect(filtered.classes.map((c) => [c.id, c.tally.points, c.position])).toEqual([["a", 3, 1], ["b", 2, 2]]);
  });
});

describe("physical medals for the factory", () => {
  const team = (id: string, students: number, className = "1º A") => ({ id, name: `Equipe ${id}`, className, students });

  it("orders one medal per student: 2 teams of 3 in 1º lugar = 6 gold medals", () => {
    const order = factoryOrder([
      { team: team("a", 3), kind: "ouro" },
      { team: team("b", 3), kind: "ouro" },
      { team: team("c", 2), kind: "prata" },
      { team: team("d", 1), kind: "honra" },
      { team: team("vazia", 0), kind: "bronze" },
    ]);
    expect(order.lines.map((l) => [l.kind, l.teams.length, l.medals])).toEqual([
      ["ouro", 2, 6],
      ["prata", 1, 2],
      ["bronze", 0, 0],
      ["honra", 1, 1],
    ]);
    expect(order.total).toBe(9);
    expect(factoryOrderText("Classificação final", order)).toBe(
      "Pedido de medalhas — Classificação final\n- Ouro (1º lugar): 6 medalha(s) — 2 equipe(s)\n- Prata (2º lugar): 2 medalha(s) — 1 equipe(s)\n- Honra ao Mérito: 1 medalha(s) — 1 equipe(s)\nTotal: 9 medalha(s)",
    );
    expect(factoryOrderCsv(order).split("\r\n")).toHaveLength(6);
  });

  it("turns the final placement into a medal, tied teams sharing the place, and gives none to a team without medals", () => {
    const t = (points: number) => ({ ...tallyMedals([]), total: points > 0 ? 1 : 0, points });
    expect(finalAward(1, t(3))).toBe("ouro");
    expect(finalAward(1, t(3))).toBe("ouro");
    expect(finalAward(3, t(1))).toBe("bronze");
    expect(finalAward(4, t(0.5))).toBe("honra");
    expect(finalAward(5, t(0))).toBeNull();
  });
});
