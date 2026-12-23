import type { ExecutiveSituation } from "@/lib/process-executive";

/* ------------------------------------------------------------------ */
/* Opções executivas                                                   */
/* ------------------------------------------------------------------ */

export const SITUACOES = [
  { key: "todas", label: "Todas as situações" },
  { key: "vencido", label: "Vencido / atrasado" },
  { key: "ate_15", label: "Até 15 dias (crítico)" },
  { key: "16_30", label: "16 a 30 dias" },
  { key: "ate_30", label: "Até 30 dias (acumulado)" },
  { key: "31_60", label: "31 a 60 dias" },
  { key: "61_100", label: "61 a 100 dias (Régua Giro)" },
  { key: "a_renovar", label: "A Renovar SAP (≤ 100d)" },
  { key: "acima_100", label: "Acima de 100 dias" },
  { key: "sem_data", label: "Sem data prevista" },
  { key: "concluido", label: "Concluído (histórico)" },
  { key: "cancelado", label: "Cancelado (histórico)" },
];

export const VALORES = [
  { key: "todos", label: "Todos os valores" },
  { key: "100k", label: "Acima de R$ 100 mil" },
  { key: "500k", label: "Acima de R$ 500 mil" },
  { key: "1m", label: "Acima de R$ 1 milhão" },
  { key: "5m", label: "Acima de R$ 5 milhões" },
  { key: "sem", label: "Sem valor informado" },
];

export const SALDOS = [
  { key: "todos", label: "Saldo: todos" },
  { key: "com_saldo", label: "Com itens com saldo" },
  { key: "sem_saldo", label: "100% sem saldo (ruptura)" },
  { key: "com_esgotados", label: "Com itens esgotados" },
  { key: "integral", label: "Com saldo integral" },
  { key: "500k", label: "Saldo disponível ≥ R$ 500 mil" },
];

export const ALERTAS = [
  { key: "todos", label: "Todos os alertas" },
  { key: "criticos", label: "Críticos imediatos (vencidos ou ≤ 15d)" },
  { key: "a_renovar", label: "Carteira A Renovar (vigentes ≤ 100d)" },
  { key: "itens_esgotados", label: "Atas vigentes com itens esgotados" },
  { key: "sem_saldo", label: "Atas vigentes 100% sem saldo" },
  { key: "andamento_atrasado", label: "Andamento atrasado ou sem previsão" },
  { key: "sem_contrato", label: "Finalizados sem nº contrato SAP" },
  { key: "por_valor", label: "SAP Por Valor (fora do padrão Qtd.)" },
  { key: "por_quantidade", label: "SAP padrão Por Quantidade" },
  { key: "fornecedor_multiplo", label: "Fornecedor com múltiplas atas (≥ 2)" },
];

export const MODALIDADES_BASE = ["Ato Convocatório", "Cotação Simplificada", "Dispensa", "Exclusividade", "Inexigibilidade", "Ata / Catálogo", "Não informada"];

export const SORTS = [
  { key: "prazo", label: "Menor prazo" },
  { key: "valor", label: "Maior valor R$" },
  { key: "valor_disponivel", label: "Maior saldo R$" },
  { key: "saving", label: "Maior saving R$" },
  { key: "quantidade", label: "Maior quantidade de itens" },
];

export const QUICK_ALERTS = [
  { key: "todos", label: "Todos" },
  { key: "criticos", label: "Críticos" },
  { key: "a_renovar", label: "A Renovar" },
  { key: "itens_esgotados", label: "Itens esgotados" },
  { key: "sem_saldo", label: "100% sem saldo" },
  { key: "andamento_atrasado", label: "Andamento atrasado" },
];

export const ORIGENS: Record<string, string> = {
  "card-concluidas": "Atas concluídas (válidas)",
  "card-andamento": "Atas em andamento",
  "card-saldo": "Itens com saldo nos contratos válidos",
  "card-sem_saldo": "Itens sem saldo nos contratos válidos",
  "card-vencidas": "Atas vencidas sem ação",
  "card-a_vencer": "Atas a vencer",
  "atalho-criticos": "Críticos imediatos",
  "atalho-renovar": "Carteira A Renovar",
  "atalho-sem-saldo": "Atas vigentes com itens esgotados",
  "atalho-andamento": "Atas em andamento",
  comprador: "Comprador selecionado no Panorama",
  fornecedor: "Fornecedor selecionado no Panorama",
  processo: "Processo e vínculos",
  "saldo-executivo": "Processos com saldo no recorte",
  "saving-executivo": "Processos com saving no recorte",
  "status-renovacao": "Contrato no Status de renovações",
};

export const SITUACAO_LABEL: Record<ExecutiveSituation, string> = {
  vencido: "Vencido",
  ate_15: "Crítico ≤15d",
  "16_30": "16 a 30d",
  "31_60": "31 a 60d",
  "61_100": "A Renovar ≤100d",
  acima_100: "Vigente >100d",
  sem_data: "Sem data",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

export interface Facets {
  areas: { value: string; total: number }[];
  etapas: { value: string; total: number }[];
  naturezas: { value: string; total: number }[];
  compradores: { value: string; total: number }[];
  modalidades: { value: string; total: number }[];
  grupos: { value: string; total: number }[];
  fornecedores: { value: string; total: number }[];
}
