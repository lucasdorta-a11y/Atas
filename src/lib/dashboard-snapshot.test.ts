import { describe, it, expect } from "vitest";
import {
  emptyDashboardSnapshot,
  extractSnapshotPayload,
  hasSnapshotPayloadMeaningfulData,
  defaultPreviousSnapshot,
  SNAPSHOT_BLOCK_KEYS,
  SNAPSHOT_AREAS,
  type SnapshotSourceSheet,
} from "@/lib/dashboard-snapshot";

describe("emptyDashboardSnapshot", () => {
  it("cria payload vazio com schemaVersion 2", () => {
    const p = emptyDashboardSnapshot(null);
    expect(p.schemaVersion).toBe(2);
    expect(p.referenceDate).toBeNull();
    expect(p.sourceFiles).toEqual([]);
    expect(p.kpis.concluidasAtas).toBeNull();
    expect(p.atasConcluidas).toEqual([]);
    expect(p.coverage.found).toEqual([]);
    expect(p.coverage.missing).toEqual([]);
  });

  it("preserva referenceDate e sourceFiles", () => {
    const p = emptyDashboardSnapshot("2026-06-10", ["base.xlsx"]);
    expect(p.referenceDate).toBe("2026-06-10");
    expect(p.sourceFiles).toEqual(["base.xlsx"]);
  });

  it("inicializa todas as áreas", () => {
    const p = emptyDashboardSnapshot(null);
    for (const area of SNAPSHOT_AREAS) {
      expect(p.evolucao[area]).toBeDefined();
      expect(p.topCompradores[area]).toBeDefined();
      expect(p.fornecedores[area]).toEqual([]);
      expect(p.statusAtas[area]).toBeNull();
    }
  });
});

describe("hasSnapshotPayloadMeaningfulData", () => {
  it("retorna false para null", () => {
    expect(hasSnapshotPayloadMeaningfulData(null)).toBe(false);
  });
  it("retorna false para undefined", () => {
    expect(hasSnapshotPayloadMeaningfulData(undefined)).toBe(false);
  });
  it("retorna false para payload vazio sem coverage", () => {
    const p = emptyDashboardSnapshot(null);
    expect(hasSnapshotPayloadMeaningfulData(p)).toBe(false);
  });
  it("retorna true quando há blocos encontrados", () => {
    const p = emptyDashboardSnapshot(null);
    p.coverage.found = ["kpis-leitura"];
    expect(hasSnapshotPayloadMeaningfulData(p)).toBe(true);
  });
});

describe("extractSnapshotPayload", () => {
  it("retorna payload vazio para sheets sem blocos reconhecidos", () => {
    const sheets: SnapshotSourceSheet[] = [
      { fileName: "vazio.xlsx", sheetName: "Sheet1", matrix: [["Sem dados relevantes"]] },
    ];
    const p = extractSnapshotPayload(sheets);
    expect(p.schemaVersion).toBe(2);
    expect(p.coverage.found).toEqual([]);
    expect(p.coverage.missing.length).toBeGreaterThan(0);
  });

  it("retorna payload vazio para sheets vazias", () => {
    const sheets: SnapshotSourceSheet[] = [];
    const p = extractSnapshotPayload(sheets);
    expect(p.schemaVersion).toBe(2);
    expect(p.coverage.found).toEqual([]);
  });

  it("preserva fileNames quando fornecidos", () => {
    const sheets: SnapshotSourceSheet[] = [
      { fileName: "base1.xlsx", sheetName: "Dados", matrix: [[]] },
    ];
    const p = extractSnapshotPayload(sheets, { fileNames: ["base1.xlsx"] });
    expect(p.sourceFiles).toEqual(["base1.xlsx"]);
  });

  it("preserva referenceDate quando fornecida", () => {
    const sheets: SnapshotSourceSheet[] = [];
    const p = extractSnapshotPayload(sheets, { referenceDate: "2026-06-10" });
    expect(p.referenceDate).toBe("2026-06-10");
  });
});

describe("defaultPreviousSnapshot", () => {
  it("tem referenceDate 2026-10-13", () => {
    const p = defaultPreviousSnapshot();
    expect(p.referenceDate).toBe("2026-10-13");
  });

  it("tem KPIs populados", () => {
    const p = defaultPreviousSnapshot();
    expect(p.kpis.concluidasAtas).not.toBeNull();
    expect(p.kpis.andamentoAtas).not.toBeNull();
  });
});

describe("constantes de snapshot", () => {
  it("SNAPSHOT_BLOCK_KEYS contém os 12 blocos esperados", () => {
    expect(SNAPSHOT_BLOCK_KEYS).toHaveLength(12);
    expect(SNAPSHOT_BLOCK_KEYS).toContain("kpis-leitura");
    expect(SNAPSHOT_BLOCK_KEYS).toContain("status-atas");
    expect(SNAPSHOT_BLOCK_KEYS).toContain("atas-concluidas");
  });

  it("SNAPSHOT_AREAS contém as 3 áreas", () => {
    expect(SNAPSHOT_AREAS).toEqual(["INDIRETOS", "DIRETOS", "CAPEX"]);
  });
});
