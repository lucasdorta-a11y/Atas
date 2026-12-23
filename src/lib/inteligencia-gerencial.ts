import type { ExecutiveProcess } from "@/lib/process-executive";
import { formatObservacaoResumo } from "@/lib/observacoes";

const PULVERIZADO_ATAS = 3;
const PULVERIZADO_FORN = 2;
const CONC_ALTA = 0.6;
const CONC_MEDIA = 0.35;
const REGUA = 100;

export interface GrupoPulverizacao {
  grupo: string;
  atas: number;
  itens: number;
  fornecedores: number;
  compradores: number;
  dominante: string;
  leitura: string;
  decisao: string;
  share: number;
}

export interface PontoRegua {
  contrato: string;
  dias: number;
  status: "valida" | "avencer" | "vencida";
  area: string;
  vencimento: string | null;
  etapa: string | null;
  observacao: string | null;
}

export interface QualidadeCard {
  key: string;
  titulo: string;
  total: number;
  responsaveis: string;
}

function stripCode(value: string): string {
  return value.replace(/\s*\([A-Z]?\d+\)\s*$/i, "").trim();
}

export function gruposPulverizacao(rows: ExecutiveProcess[]): GrupoPulverizacao[] {
  const vigentes = rows.filter((row) => row.natureza === "Contratos Vigentes" && row.grupo && row.grupo !== "Não classificado");
  const byGroup = new Map<string, ExecutiveProcess[]>();
  for (const row of vigentes) {
    const key = row.grupo!;
    const list = byGroup.get(key) ?? [];
    list.push(row);
    byGroup.set(key, list);
  }
  const groups: GrupoPulverizacao[] = [];
  for (const [grupo, list] of byGroup) {
    const atas = new Set(list.map((row) => row.numero)).size;
    const itens = list.reduce((sum, row) => sum + (row.quantidade ?? 0), 0);
    const suppliers = new Map<string, number>();
    const buyers = new Set<string>();
    for (const row of list) {
      const name = stripCode(row.fornecedorPrincipal || row.fornecedor || "") || "Sem fornecedor";
      suppliers.set(name, (suppliers.get(name) ?? 0) + (row.quantidade ?? 0));
      if (row.responsavel) buyers.add(row.responsavel);
    }
    const ranked = [...suppliers.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const dominante = ranked[0]?.[0] ?? "—";
    const share = itens > 0 ? (ranked[0]?.[1] ?? 0) / itens : 0;
    const supplierReading = share >= CONC_ALTA ? "Alta concentração" : share >= CONC_MEDIA ? "Concentração relevante" : "Fornecimento pulverizado";
    const opportunity = atas >= PULVERIZADO_ATAS && suppliers.size >= PULVERIZADO_FORN
      ? "Priorizar estudo de consolidação"
      : atas > 1 && share >= CONC_ALTA
        ? "Avaliar unificação com fornecedor dominante"
        : atas > 1
          ? "Revisar estratégia na renovação"
          : share >= CONC_ALTA
            ? "Monitorar dependência do fornecedor"
            : "Manter acompanhamento";
    groups.push({
      grupo, atas, itens, fornecedores: suppliers.size, compradores: buyers.size, dominante, leitura: supplierReading, decisao: opportunity, share,
    });
  }
  return groups.sort((a, b) => b.atas - a.atas || b.itens - a.itens).slice(0, 15);
}

export function pontosRegua(rows: ExecutiveProcess[]): PontoRegua[] {
  return rows
    .filter((row) => row.natureza === "Contratos Vigentes" && row.diasExecutivo !== null)
    .map((row) => {
      const dias = row.diasExecutivo as number;
      const status: PontoRegua["status"] = dias < 0 || row.situacaoExecutiva === "vencido" ? "vencida" : dias <= REGUA ? "avencer" : "valida";
      return {
        contrato: row.numero,
        dias,
        status,
        area: row.area ?? "",
        vencimento: row.data_fim,
        etapa: row.etapa || row.status_renovacao || row.situacao_fonte,
        observacao: formatObservacaoResumo(row.observacaoRecente, 140),
      };
    });
}

export function qualidadeAtualizacao(rows: ExecutiveProcess[]): QualidadeCard[] {
  const andamento = rows.filter((row) => row.natureza === "Atas em Andamento");
  const vigentes = rows.filter((row) => row.natureza === "Contratos Vigentes");
  const count = (list: ExecutiveProcess[], key: string) => {
    const byBuyer = new Map<string, number>();
    for (const row of list) {
      const buyer = row.responsavel || "Não informado";
      byBuyer.set(buyer, (byBuyer.get(buyer) ?? 0) + 1);
    }
    const top = [...byBuyer.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    return {
      key,
      total: list.length,
      responsaveis: top.length ? top.map(([name, n]) => `${name} (${n})`).join(", ") : "Nenhum comprador com pendência",
    };
  };
  const semEstimativa = andamento.filter((row) => !row.data_previsao && !row.data_fim);
  const semInicio = andamento.filter((row) => !row.data_inicio);
  const semItens = andamento.filter((row) => !row.quantidade);
  const semTipo = vigentes.filter((row) => !row.tipoDocSap);
  return [
    { ...count(semEstimativa, "ativosSemEstimativa"), titulo: "Sem estimativa de conclusão" },
    { ...count(semInicio, "ativosSemInicio"), titulo: "Sem data de início" },
    { ...count(semItens, "semItens"), titulo: "Sem quantidade de itens" },
    { ...count(semTipo, "tipoContrato"), titulo: "Tipo de contrato não informado" },
  ];
}
