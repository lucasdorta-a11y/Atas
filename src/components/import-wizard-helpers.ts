import { fmtCurrency, fmtInt } from "@/lib/format";
import type { DashboardSnapshotPayload } from "@/lib/dashboard-snapshot";
import type { Issue } from "@/lib/domain";

/* ------------------------------------------------------------------ */
/* Etapas do wizard                                                    */
/* ------------------------------------------------------------------ */

export const STEPS = [
  { n: 1, label: "Arquivo" },
  { n: 2, label: "Tipo de base" },
  { n: 3, label: "Resumo automático" },
  { n: 4, label: "Revisão" },
  { n: 5, label: "Concluído" },
];

/* ------------------------------------------------------------------ */
/* Tipos                                                               */
/* ------------------------------------------------------------------ */

export interface ValidateResponse {
  ok: boolean;
  erro?: string;
  resumo?: {
    validos: number;
    ignoradas: number;
    duplicadas: number;
    avisos: number;
    valorTotal: number;
    itensTotal: number;
    valorCobertura: number;
    itensCobertura: number;
    issuesAmostra: Issue[];
    issuesTotal: number;
  };
  snapshotCoverage?: { found: string[]; missing: string[] };
  snapshotMeaningful?: boolean;
  datasetId?: number;
}

/* ------------------------------------------------------------------ */
/* Funções utilitárias                                                 */
/* ------------------------------------------------------------------ */

export function metricPair(atas: number | null, itens: number | null): string | null {
  const parts = [
    atas === null ? null : `${fmtInt(atas)} atas`,
    itens === null ? null : `${fmtInt(itens)} itens`,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : null;
}

export function snapshotBlockDetail(payload: DashboardSnapshotPayload, key: string): string | null {
  switch (key) {
    case "kpis-leitura":
      return metricPair(payload.kpis.concluidasAtas, payload.kpis.concluidasItens)
        ?? metricPair(payload.kpis.andamentoAtas, payload.kpis.andamentoItens);
    case "valores-por-area": {
      const count = Object.values(payload.valueAreas).filter((area) => area.valor !== null).length;
      return count ? `${fmtInt(count)} áreas com valor reconhecido` : null;
    }
    case "saving": {
      const value = payload.savingTotal.valorSaving ?? payload.savingTotal.savingHist ?? payload.savingTotal.savingProp;
      return value === null ? null : `Saving ${fmtCurrency(value)}`;
    }
    case "top-compradores": {
      const count = Object.values(payload.topCompradores).reduce((sum, area) => sum + area.buyers.length, 0);
      return count ? `${fmtInt(count)} compradores listados` : null;
    }
    case "fornecedores": {
      const count = payload.fornecedoresGeral.length
        || Object.values(payload.fornecedores).reduce((sum, area) => sum + area.length, 0);
      return count ? `${fmtInt(count)} fornecedores listados` : null;
    }
    case "evolucao": {
      const count = Object.values(payload.evolucao).filter((area) =>
        Object.values(area).some((value) => value !== null),
      ).length;
      return count ? `${fmtInt(count)} áreas reconhecidas` : null;
    }
    case "previsao-faixas": {
      const count = Object.values(payload.previsoes).reduce(
        (sum, band) => sum + Object.values(band).filter((area) => area.atas !== null || area.itens !== null).length,
        0,
      );
      return count ? `${fmtInt(count)} faixas com dados` : null;
    }
    case "previsao-meses": {
      const count = Object.values(payload.previsaoMeses).reduce((sum, area) => sum + area.rows.length, 0);
      return count ? `${fmtInt(count)} linhas mensais` : null;
    }
    case "previsoes-cruzadas": {
      const count = Object.values(payload.previsoes).reduce(
        (sum, band) => sum + Object.values(band).reduce((areaSum, area) => areaSum + area.buyers.length, 0),
        0,
      );
      return count ? `${fmtInt(count)} compradores com previsão` : null;
    }
    case "atas-concluidas":
      return payload.atasConcluidas.length ? `${fmtInt(payload.atasConcluidas.length)} atas finalizadas` : null;
    case "contratos-fornecedores": {
      const count = Object.keys(payload.fornecedoresPorContrato).length;
      return count ? `${fmtInt(count)} contratos relacionados` : null;
    }
    case "status-atas": {
      const count = Object.values(payload.statusAtas).filter(Boolean).length;
      return count ? `${fmtInt(count)} áreas reconhecidas` : null;
    }
    default:
      return null;
  }
}
