import { describe, expect, it } from "vitest";

import { activeGroupKey, groupCounts, MENU, menuAlert } from "./menu";

const group = (key) => MENU.find((entry) => entry.key === key);

describe("menu por áreas", () => {
  it("não repete nem perde tela", () => {
    const links = MENU.flatMap((entry) => entry.items ?? entry).map((item) => item.to);
    expect(links).toHaveLength(13);
    expect(new Set(links).size).toBe(13);
  });

  it("acha a área da tela, inclusive nas telas de dentro", () => {
    expect(activeGroupKey("/admin/students/123")).toBe("school");
    expect(activeGroupKey("/admin/administration/partners")).toBe("management");
    expect(activeGroupKey("/admin/contacts")).toBe("interested");
    expect(activeGroupKey("/admin")).toBeNull();
    expect(activeGroupKey("/admin/tarefas")).toBeNull();
  });

  it("área fechada soma as pendências por cor", () => {
    const counts = groupCounts(group("interested"), { overdue: 2, followUpsDue: 3 });
    expect(counts).toEqual([
      { value: 5, urgency: "alert", title: "experimentais sem baixa e retornos vencidos" },
    ]);
    expect(groupCounts(group("school"), { studentsOverdue: 1, formsToReview: 4 }).map((c) => [c.urgency, c.value])).toEqual([
      ["alert", 1],
      ["attention", 4],
    ]);
    expect(groupCounts(group("management"), { overdue: 2 })).toEqual([]);
    expect(groupCounts(group("school"), null)).toEqual([]);
  });

  it("o alerta do celular olha dentro das áreas e prefere o vermelho", () => {
    expect(menuAlert({ toConfirm: 2, studentsOverdue: 1 })?.urgency).toBe("alert");
    expect(menuAlert({})).toBeNull();
  });
});
