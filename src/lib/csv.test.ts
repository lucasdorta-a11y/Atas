import { describe, it, expect } from "vitest";
import { csvEscape, buildCsv } from "@/lib/csv";

describe("csvEscape", () => {
  it("retorna vazio para null/undefined", () => {
    expect(csvEscape(null)).toBe("");
    expect(csvEscape(undefined)).toBe("");
  });

  it("preserva texto simples", () => {
    expect(csvEscape("PA-001")).toBe("PA-001");
  });

  it("protege contra injeção de fórmula (=)", () => {
    expect(csvEscape("=cmd|' /C calc'!A0")).toBe("'=cmd|' /C calc'!A0");
  });

  it("protege contra injeção de fórmula (+)", () => {
    expect(csvEscape("+1+1")).toBe("'+1+1");
  });

  it("protege contra injeção de fórmula (-)", () => {
    expect(csvEscape("-1-1")).toBe("'-1-1");
  });

  it("protege contra injeção de fórmula (@)", () => {
    expect(csvEscape("@SUM(A1)")).toBe("'@SUM(A1)");
  });

  it("escapa valores com aspas duplicando-as", () => {
    expect(csvEscape('texto "com aspas"')).toBe('"texto ""com aspas"""');
  });

  it("escapa valores com ponto-e-vírgula envolvendo em aspas", () => {
    expect(csvEscape("a;b;c")).toBe('"a;b;c"');
  });

  it("escapa valores com quebra de linha", () => {
    expect(csvEscape("linha1\nlinha2")).toBe('"linha1\nlinha2"');
  });

  it("formata Date como dd/mm/aaaa", () => {
    const d = new Date(2026, 0, 15);
    expect(csvEscape(d)).toBe("15/01/2026");
  });
});

describe("buildCsv", () => {
  it("gera CSV com BOM UTF-8", () => {
    const csv = buildCsv(["A", "B"], [["1", "2"]]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
  });

  it("usa ponto-e-vírgula como separador", () => {
    const csv = buildCsv(["A", "B"], [["1", "2"]]);
    expect(csv).toContain("A;B");
    expect(csv).toContain("1;2");
  });

  it("usa \\r\\n como quebra de linha", () => {
    const csv = buildCsv(["A"], [["1"], ["2"]]);
    expect(csv).toContain("1\r\n2");
  });

  it("protege contra injeção de fórmula nos valores", () => {
    const csv = buildCsv(["A"], [["=cmd|' /C calc'!A0"]]);
    expect(csv).toContain("'=cmd");
    expect(csv).not.toMatch(/[^']=[a-z]/i);
  });
});
