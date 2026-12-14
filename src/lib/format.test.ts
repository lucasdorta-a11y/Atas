import { describe, it, expect } from "vitest";
import { fmtCurrency, fmtInt, fmtNum, fmtDate, fmtDateLong, todayISO, prazoRelativo } from "@/lib/format";

describe("fmtCurrency", () => {
  it("formata valor pt-BR", () => {
    expect(fmtCurrency(1234.56)).toMatch(/R\$/);
    expect(fmtCurrency(1234.56)).toContain("1.234,56");
  });
  it("retorna — para null/undefined/NaN", () => {
    expect(fmtCurrency(null)).toBe("—");
    expect(fmtCurrency(undefined)).toBe("—");
    expect(fmtCurrency(NaN)).toBe("—");
  });
});

describe("fmtInt", () => {
  it("formata inteiro pt-BR", () => {
    expect(fmtInt(1234567)).toBe("1.234.567");
  });
  it("retorna — para null", () => {
    expect(fmtInt(null)).toBe("—");
  });
});

describe("fmtNum", () => {
  it("formata número com 2 casas decimais", () => {
    expect(fmtNum(1234.5)).toBe("1.234,5");
    expect(fmtNum(1234.567)).toBe("1.234,57");
  });
  it("retorna — para NaN", () => {
    expect(fmtNum(NaN)).toBe("—");
  });
});

describe("fmtDate", () => {
  it("converte ISO para dd/mm/aaaa", () => {
    expect(fmtDate("2026-01-15")).toBe("15/01/2026");
  });
  it("retorna — para null/vazio", () => {
    expect(fmtDate(null)).toBe("—");
    expect(fmtDate("")).toBe("—");
  });
});

describe("fmtDateLong", () => {
  it("converte ISO para formato longo pt-BR", () => {
    const r = fmtDateLong("2026-01-15");
    expect(r).toContain("15");
    expect(r).toContain("2026");
  });
  it("retorna — para null", () => {
    expect(fmtDateLong(null)).toBe("—");
  });
});

describe("todayISO", () => {
  it("retorna string no formato aaaa-mm-dd", () => {
    const iso = todayISO();
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("prazoRelativo", () => {
  it("retorna vazio para null", () => {
    expect(prazoRelativo(null)).toBe("");
  });
  it("dias negativos: há N dias", () => {
    expect(prazoRelativo(-5)).toBe("há 5 dias");
  });
  it("dias negativo -1: há 1 dia", () => {
    expect(prazoRelativo(-1)).toBe("há 1 dia");
  });
  it("zero: vence hoje", () => {
    expect(prazoRelativo(0)).toBe("vence hoje");
  });
  it("dias positivo: em N dias", () => {
    expect(prazoRelativo(5)).toBe("em 5 dias");
  });
  it("dia 1: em 1 dia", () => {
    expect(prazoRelativo(1)).toBe("em 1 dia");
  });
});
