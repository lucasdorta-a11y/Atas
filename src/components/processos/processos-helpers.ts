import type { ExecutiveFilters } from "@/lib/process-executive";
import type { ExecutiveProcess } from "@/lib/process-executive";
import { EMPTY_EXECUTIVE_FILTERS } from "@/lib/process-executive";
import {
  SITUACOES,
  VALORES,
  SALDOS,
  ALERTAS,
  MODALIDADES_BASE,
  type Facets,
} from "./processos-types";

/* ------------------------------------------------------------------ */
/* Funções utilitárias de facetas e filtros                            */
/* ------------------------------------------------------------------ */

export function facet(
  rows: ExecutiveProcess[],
  select: (row: ExecutiveProcess) => string | null,
): { value: string; total: number }[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const value = select(row)?.trim();
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
    .map(([value, total]) => ({ value, total }));
}

export function facetOptions(values: { value: string; total: number }[] | undefined) {
  return (values ?? []).map((item) => ({ key: item.value, label: `${item.value} (${item.total})` }));
}

export function modalidadeOptions(values: { value: string; total: number }[] | undefined) {
  const counts = new Map((values ?? []).map((item) => [item.value, item.total]));
  for (const value of MODALIDADES_BASE) if (!counts.has(value)) counts.set(value, 0);
  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
    .map(([value, total]) => ({ key: value, label: total > 0 ? `${value} (${total})` : value }));
}

export function monthFilterOptions(rows: ExecutiveProcess[]): { key: string; label: string }[] {
  const months = [...new Set(
    rows
      .filter((row) => row.natureza === "Atas em Andamento" && row.data_previsao)
      .map((row) => row.data_previsao!.slice(0, 7))
      .filter((value) => /^\d{4}-\d{2}$/.test(value)),
  )].sort();
  const names = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  return [
    { key: "todos", label: "Todas as previsões" },
    { key: "vencidas", label: "Vencida / sem previsão" },
    ...months.map((value) => {
      const [year, month] = value.split("-").map(Number);
      return { key: value, label: `${names[month - 1]}/${year}` };
    }),
  ];
}

export function filterChips(filters: ExecutiveFilters): Array<{ key: keyof ExecutiveFilters; label: string }> {
  const labels: Partial<Record<keyof ExecutiveFilters, string>> = {
    area: "Área", natureza: "Natureza", situacao: "Situação", etapa: "Etapa", comprador: "Comprador",
    valor: "Valor", saldo: "Saldo", modalidade: "Modalidade", grupo: "Categoria", fornecedor: "Fornecedor",
    alerta: "Alerta", carteira: "Carteira", saving: "Saving", mes: "Previsão",
  };
  const valueLabels = new Map<string, string>([
    ...SITUACOES, ...VALORES, ...SALDOS, ...ALERTAS,
    { key: "concluidas", label: "Concluídas válidas" }, { key: "a_vencer", label: "A vencer / renovar" }, { key: "vencidas", label: "Vencidas sem ação" },
    { key: "com", label: "Somente com saving" },
  ].map((item) => [item.key, item.label]));
  const chips: Array<{ key: keyof ExecutiveFilters; label: string }> = [];
  if (filters.q) chips.push({ key: "q", label: `Busca: ${filters.q}` });
  for (const [key, label] of Object.entries(labels) as Array<[keyof ExecutiveFilters, string]>) {
    const value = filters[key];
    if (value === EMPTY_EXECUTIVE_FILTERS[key]) continue;
    const valueLabel = key === "mes" && value === "vencidas" ? "Vencida / sem previsão" : valueLabels.get(value) ?? value;
    chips.push({ key, label: `${label}: ${valueLabel}` });
  }
  return chips;
}
