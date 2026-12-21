import { describe, it, expect } from "vitest";
import { extractConsolidatedGiro, type ConsolidatedGiroExtraction } from "@/lib/consolidated-giro";
import type { SnapshotSourceSheet } from "@/lib/dashboard-snapshot";

describe("extractConsolidatedGiro", () => {
  it("retorna null para sheets sem cabeçalhos da base consolidada", () => {
    const sheets: SnapshotSourceSheet[] = [
      { fileName: "legado.xlsx", sheetName: "GIRO 01", matrix: [["Dados antigos sem cabeçalhos consolidados"]] },
    ];
    const result = extractConsolidatedGiro(sheets);
    expect(result).toBeNull();
  });

  it("retorna null para sheets vazias", () => {
    const sheets: SnapshotSourceSheet[] = [];
    const result = extractConsolidatedGiro(sheets);
    expect(result).toBeNull();
  });

  it("lança erro quando a base de contratos é detectada mas faltam bases de negociação/renovação", () => {
    // Sheet com cabeçalhos da Base - Controle de Contratos mas sem as outras duas bases
    const sheets: SnapshotSourceSheet[] = [
      {
        fileName: "controle.xlsx",
        sheetName: "Base",
        matrix: [
          ["Data de referência: 10/06/2026"],
          ["CW", "Contrato", "Cód SAP", "Valor total", "Área", "Status do CW"],
          ["4500000001", "123456", "1000", "50.000,00", "INDIRETOS", "Aprovado"],
        ],
      },
    ];
    expect(() => extractConsolidatedGiro(sheets)).toThrow();
  });
});
