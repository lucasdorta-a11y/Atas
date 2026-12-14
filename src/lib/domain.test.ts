import { describe, it, expect } from "vitest";
import {
  parseDateBR,
  parseNumberBR,
  normalizeArea,
  normalizeSituacao,
  normalizeConsumo,
  normalizeRenovacao,
  sanitizeUrl,
  situacaoPrazo,
  transformAndValidate,
  stripAccents,
  normText,
  cleanCell,
  toISODateLocal,
} from "@/lib/domain";

/* ------------------------------------------------------------------ */
/* Normalização textual                                                */
/* ------------------------------------------------------------------ */
describe("stripAccents", () => {
  it("remove acentos", () => {
    expect(stripAccents("São Paulo – café")).toBe("Sao Paulo – cafe");
  });
  it("string sem acentos permanece igual", () => {
    expect(stripAccents("abc123")).toBe("abc123");
  });
});

describe("normText", () => {
  it("normaliza para minúsculas sem acentos", () => {
    expect(normText("  AÇÕES  ")).toBe("acoes");
  });
  it("colapsa espaços múltiplos", () => {
    expect(normText("a   b\t c")).toBe("a b c");
  });
});

describe("cleanCell", () => {
  it("retorna null para null/undefined/vazio", () => {
    expect(cleanCell(null)).toBeNull();
    expect(cleanCell(undefined)).toBeNull();
    expect(cleanCell("")).toBeNull();
    expect(cleanCell("   ")).toBeNull();
  });
  it("converte Date para ISO", () => {
    const d = new Date(2026, 0, 15);
    expect(cleanCell(d)).toBe("2026-01-15");
  });
  it("substitui nbsp por espaço", () => {
    expect(cleanCell("a\u00a0b")).toBe("a b");
  });
});

/* ------------------------------------------------------------------ */
/* parseDateBR                                                         */
/* ------------------------------------------------------------------ */
describe("parseDateBR", () => {
  it("parse dd/mm/aaaa", () => {
    expect(parseDateBR("15/01/2026", "x")).toEqual({ iso: "2026-01-15" });
  });
  it("parse aaaa-mm-dd", () => {
    expect(parseDateBR("2026-01-15", "x")).toEqual({ iso: "2026-01-15" });
  });
  it("parse dd-mm-aaaa", () => {
    expect(parseDateBR("15-01-2026", "x")).toEqual({ iso: "2026-01-15" });
  });
  it("parse dd.mm.aaaa", () => {
    expect(parseDateBR("15.01.2026", "x")).toEqual({ iso: "2026-01-15" });
  });
  it("retorna null para string vazia", () => {
    expect(parseDateBR("", "x")).toEqual({ iso: null });
  });
  it("retorna null para formato irreconhecível", () => {
    const r = parseDateBR("não é data", "x");
    expect(r.iso).toBeNull();
    expect(r.warning).toBeTruthy();
  });
  it("retorna null para data inválida (32/01)", () => {
    const r = parseDateBR("32/01/2026", "x");
    expect(r.iso).toBeNull();
    expect(r.warning).toBeTruthy();
  });
  it("avisa sobre ano de 2 dígitos", () => {
    const r = parseDateBR("15/01/26", "x");
    expect(r.iso).toBe("2026-01-15");
    expect(r.warning).toContain("2 dígitos");
  });
  it("rejeita mês > 12", () => {
    const r = parseDateBR("15/13/2026", "x");
    expect(r.iso).toBeNull();
    expect(r.warning).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ */
/* parseNumberBR                                                       */
/* ------------------------------------------------------------------ */
describe("parseNumberBR", () => {
  it("parse valor pt-BR com vírgula decimal", () => {
    expect(parseNumberBR("1.234,56", { label: "v" })).toEqual({ value: 1234.56 });
  });
  it("parse valor com R$", () => {
    expect(parseNumberBR("R$ 1.234,56", { label: "v" })).toEqual({ value: 1234.56 });
  });
  it("parse número simples", () => {
    expect(parseNumberBR("42", { label: "v" })).toEqual({ value: 42 });
  });
  it("parse negativo entre parênteses", () => {
    expect(parseNumberBR("(100,00)", { label: "v" })).toEqual({ value: -100 });
  });
  it("retorna null para vazio", () => {
    expect(parseNumberBR("", { label: "v" })).toEqual({ value: null });
  });
  it("retorna null para não-numérico", () => {
    const r = parseNumberBR("abc", { label: "v" });
    expect(r.value).toBeNull();
    expect(r.warning).toBeTruthy();
  });
  it("interpreta 3.054 como milhar quando integer=true", () => {
    const r = parseNumberBR("3.054", { integer: true, label: "q" });
    expect(r.value).toBe(3054);
    expect(r.warning).toContain("milhar");
  });
  it("aceita number direto", () => {
    expect(parseNumberBR(42.5, { label: "v" })).toEqual({ value: 42.5 });
  });
  it("arredonda quantidade não inteira", () => {
    const r = parseNumberBR(3.7, { integer: true, label: "q" });
    expect(r.value).toBe(4);
    expect(r.warning).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ */
/* Normalizações conservadoras                                         */
/* ------------------------------------------------------------------ */
describe("normalizeArea", () => {
  it("reconhece CAPEX", () => {
    expect(normalizeArea("CAPEX")).toBe("CAPEX");
  });
  it("reconhece Indiretos", () => {
    expect(normalizeArea("indireto")).toBe("Indiretos");
  });
  it("reconhece Diretos", () => {
    expect(normalizeArea("Diretos")).toBe("Diretos");
  });
  it("retorna null para área desconhecida", () => {
    expect(normalizeArea("XYZ")).toBeNull();
  });
  it("retorna null para null", () => {
    expect(normalizeArea(null)).toBeNull();
  });
});

describe("normalizeSituacao", () => {
  it("reconhece concluído", () => {
    expect(normalizeSituacao("Concluído")).toBe("concluido");
  });
  it("reconhece finalizado", () => {
    expect(normalizeSituacao("Finalizado")).toBe("concluido");
  });
  it("reconhece cancelado", () => {
    expect(normalizeSituacao("Cancelado")).toBe("cancelado");
  });
  it("retorna null para situação não conclusiva", () => {
    expect(normalizeSituacao("Em andamento")).toBeNull();
  });
});

describe("normalizeConsumo", () => {
  it("reconhece Com Saldo", () => {
    expect(normalizeConsumo("Com Saldo")).toBe("Com Saldo");
  });
  it("reconhece Sem Saldo", () => {
    expect(normalizeConsumo("sem saldo")).toBe("Sem Saldo");
  });
  it("reconhece Consumido", () => {
    expect(normalizeConsumo("consumido")).toBe("Consumido");
  });
  it("retorna null para desconhecido", () => {
    expect(normalizeConsumo("xyz")).toBeNull();
  });
});

describe("normalizeRenovacao", () => {
  it("reconhece Não Iniciado", () => {
    expect(normalizeRenovacao("Não iniciado")).toBe("Não Iniciado");
  });
  it("reconhece Em Renovação", () => {
    expect(normalizeRenovacao("Em renovação")).toBe("Em Renovação");
  });
  it("reconhece Criado Novo Projeto", () => {
    expect(normalizeRenovacao("novo projeto")).toBe("Criado Novo Projeto");
  });
  it("retorna null para desconhecido", () => {
    expect(normalizeRenovacao("xyz")).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
/* sanitizeUrl                                                         */
/* ------------------------------------------------------------------ */
describe("sanitizeUrl", () => {
  it("aceita http", () => {
    expect(sanitizeUrl("http://exemplo.com/doc")).toEqual({ url: "http://exemplo.com/doc" });
  });
  it("aceita https", () => {
    expect(sanitizeUrl("https://exemplo.com/doc")).toEqual({ url: "https://exemplo.com/doc" });
  });
  it("rejeita javascript:", () => {
    const r = sanitizeUrl("javascript:alert(1)");
    expect(r.url).toBeNull();
    expect(r.warning).toBeTruthy();
  });
  it("retorna null para input vazio", () => {
    expect(sanitizeUrl(null)).toEqual({ url: null });
  });
});

/* ------------------------------------------------------------------ */
/* situacaoPrazo                                                       */
/* ------------------------------------------------------------------ */
describe("situacaoPrazo", () => {
  const hoje = new Date(2026, 5, 10); // 10/06/2026

  it("concluido independente de data", () => {
    expect(situacaoPrazo("concluido", "2020-01-01", hoje)).toEqual({ chave: "concluido", dias: null });
  });
  it("cancelado independente de data", () => {
    expect(situacaoPrazo("cancelado", "2020-01-01", hoje)).toEqual({ chave: "cancelado", dias: null });
  });
  it("sem_data quando dataFim é null", () => {
    expect(situacaoPrazo(null, null, hoje)).toEqual({ chave: "sem_data", dias: null });
  });
  it("vencido quando data no passado", () => {
    const r = situacaoPrazo(null, "2026-05-01", hoje);
    expect(r.chave).toBe("vencido");
    expect(r.dias).toBeLessThan(0);
  });
  it("a_vencer quando data em 30 dias ou menos", () => {
    const r = situacaoPrazo(null, "2026-06-25", hoje);
    expect(r.chave).toBe("a_vencer");
    expect(r.dias).toBeGreaterThanOrEqual(0);
    expect(r.dias).toBeLessThanOrEqual(30);
  });
  it("em_dia quando data em mais de 30 dias", () => {
    const r = situacaoPrazo(null, "2026-12-25", hoje);
    expect(r.chave).toBe("em_dia");
    expect(r.dias).toBeGreaterThan(30);
  });
  it("vence hoje quando dias=0", () => {
    const r = situacaoPrazo(null, "2026-06-10", hoje);
    expect(r.chave).toBe("a_vencer");
    expect(r.dias).toBe(0);
  });
});

/* ------------------------------------------------------------------ */
/* transformAndValidation                                              */
/* ------------------------------------------------------------------ */
describe("transformAndValidate", () => {
  const mapping = {
    numero: "Processo",
    objeto: "Descrição",
    area: "Área",
    fornecedor: "Fornecedor",
    data_fim: "Vigência",
    valor: "Valor R$",
    quantidade: "Qtd",
  };

  it("valida linhas corretas", () => {
    const rows = [
      { Processo: "PA-001", Descrição: "Compra de insumos", Área: "Indiretos", Fornecedor: "Labex", "Vigência": "10/02/2030", "Valor R$": "1.234,56", Qtd: "10" },
    ];
    const r = transformAndValidate(rows, mapping);
    expect(r.records).toHaveLength(1);
    expect(r.skipped).toBe(0);
    expect(r.records[0].numero).toBe("PA-001");
    expect(r.records[0].area).toBe("Indiretos");
    expect(r.records[0].valor).toBe(1234.56);
    expect(r.records[0].quantidade).toBe(10);
    expect(r.records[0].dataFim).toBe("2030-02-10");
  });

  it("skips linha sem numero", () => {
    const rows = [
      { Processo: "", Descrição: "Sem número", Área: "Indiretos" },
    ];
    const r = transformAndValidate(rows, mapping);
    expect(r.records).toHaveLength(0);
    expect(r.skipped).toBe(1);
    expect(r.issues.some((i) => i.severity === "error" && i.column === "numero")).toBe(true);
  });

  it("skips linha sem objeto", () => {
    const rows = [
      { Processo: "PA-001", Descrição: "", Área: "Indiretos" },
    ];
    const r = transformAndValidate(rows, mapping);
    expect(r.records).toHaveLength(0);
    expect(r.skipped).toBe(1);
  });

  it("detecta duplicatas", () => {
    const rows = [
      { Processo: "PA-001", Descrição: "Insumos", Área: "Indiretos", Fornecedor: "Labex", "Vigência": "10/02/2030" },
      { Processo: "PA-001", Descrição: "Insumos", Área: "Indiretos", Fornecedor: "Labex", "Vigência": "10/02/2030" },
    ];
    const r = transformAndValidate(rows, mapping);
    expect(r.records).toHaveLength(1);
    expect(r.duplicates).toBe(1);
    expect(r.skipped).toBe(1);
  });

  it("preserva colunas não mapeadas em extra", () => {
    const rows = [
      { Processo: "PA-001", Descrição: "Insumos", Área: "Indiretos", "Coluna Livre": "texto extra" },
    ];
    const r = transformAndValidate(rows, mapping);
    expect(r.records[0].extra["Coluna Livre"]).toBe("texto extra");
  });

  it("usa defaultArea quando área não reconhecida", () => {
    const rows = [
      { Processo: "PA-001", Descrição: "Insumos", Área: "Setor XYZ" },
    ];
    const r = transformAndValidate(rows, mapping, { defaultArea: "Indiretos" });
    expect(r.records[0].area).toBe("Indiretos");
    expect(r.issues.some((i) => i.column === "area" && i.severity === "warning")).toBe(true);
  });
});
