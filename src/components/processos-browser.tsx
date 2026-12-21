"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  BadgeDollarSign, CircleAlert, Download,
  FileStack, Filter, FunnelX, ListFilter, PackageCheck,
  Printer, Search, SlidersHorizontal, TimerReset, X,
} from "lucide-react";
import clsx from "clsx";
import { PageHeader } from "@/components/ui";
import { fmtCurrency, fmtDateTime, fmtInt } from "@/lib/format";
import { buildCsv } from "@/lib/csv";
import { listActiveProcessRows, STATIC_DATA_EVENT } from "@/lib/static-store";
import { loadSharePointProcessos } from "@/lib/sharepoint-snapshot";
import {
  activeExecutiveFilterCount,
  EMPTY_EXECUTIVE_FILTERS,
  filterExecutiveProcesses,
  normalizeExecutiveProcesses,
  relatedProcessQuery,
  sortExecutiveProcesses,
  summarizeExecutiveProcesses,
  type ExecutiveFilters,
  type ExecutiveProcess,
} from "@/lib/process-executive";
import {
  SITUACOES,
  VALORES,
  SALDOS,
  ALERTAS,
  QUICK_ALERTS,
  SORTS,
  ORIGENS,
  SITUACAO_LABEL,
  type Facets,
} from "@/components/processos/processos-types";
import {
  facet,
  facetOptions,
  modalidadeOptions,
  monthFilterOptions,
  filterChips,
} from "@/components/processos/processos-helpers";
import {
  SummaryCard,
  ProcessTableRow,
  ProcessMobileCard,
  SelectFiltro,
  Th,
  DetalheDialog,
} from "@/components/processos/processos-components";

export function ProcessosBrowser() {
  const sp = useSearchParams();
  const [filters, setFilters] = useState<ExecutiveFilters>(() => ({
    ...EMPTY_EXECUTIVE_FILTERS,
    q: sp.get("q") ?? "",
    area: sp.get("area") ?? "todas",
    natureza: sp.get("natureza") ?? "todas",
    situacao: sp.get("situacao") ?? "todas",
    etapa: sp.get("etapa") ?? "todas",
    comprador: sp.get("comprador") ?? "todos",
    valor: sp.get("valor") ?? "todos",
    saldo: sp.get("saldo") ?? "todos",
    modalidade: sp.get("modalidade") ?? "todas",
    grupo: sp.get("grupo") ?? "todas",
    fornecedor: sp.get("fornecedor") ?? "todos",
    alerta: sp.get("alerta") ?? "todos",
    carteira: sp.get("carteira") ?? "todas",
    saving: sp.get("saving") ?? "todos",
    mes: sp.get("mes") ?? "todos",
  }));
  const [qDebounced, setQDebounced] = useState(filters.q);
  const [sort, setSort] = useState(sp.get("sort") ?? "prazo");
  const [dir, setDir] = useState<"asc" | "desc">(sp.get("dir") === "desc" || ["valor", "valor_disponivel", "saving", "quantidade"].includes(sp.get("sort") ?? "") ? "desc" : "asc");
  const [page, setPage] = useState(Math.max(1, Number(sp.get("page") ?? 1) || 1));
  const [pageSize, setPageSize] = useState(25);
  const [origem, setOrigem] = useState<string | null>(sp.get("origem"));
  const [advancedOpen, setAdvancedOpen] = useState(() => ["comprador", "valor", "saldo", "modalidade", "grupo", "fornecedor", "carteira", "saving", "mes"].some((key) => sp.get(key)));

  const [allRows, setAllRows] = useState<ExecutiveProcess[] | null>(null);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [detalhe, setDetalhe] = useState<ExecutiveProcess | null>(null);
  const lastWrittenSearch = useRef<string | null>(null);

  const sincronizarParametros = useCallback(() => {
    setFilters({
      ...EMPTY_EXECUTIVE_FILTERS,
      q: sp.get("q") ?? "", area: sp.get("area") ?? "todas", natureza: sp.get("natureza") ?? "todas",
      situacao: sp.get("situacao") ?? "todas", etapa: sp.get("etapa") ?? "todas", comprador: sp.get("comprador") ?? "todos",
      valor: sp.get("valor") ?? "todos", saldo: sp.get("saldo") ?? "todos", modalidade: sp.get("modalidade") ?? "todas",
      grupo: sp.get("grupo") ?? "todas", fornecedor: sp.get("fornecedor") ?? "todos", alerta: sp.get("alerta") ?? "todos",
      carteira: sp.get("carteira") ?? "todas", saving: sp.get("saving") ?? "todos", mes: sp.get("mes") ?? "todos",
    });
    const nextQ = sp.get("q") ?? "";
    setQDebounced(nextQ);
    const nextSort = sp.get("sort") ?? "prazo";
    setSort(nextSort);
    setDir(sp.get("dir") === "desc" || ["valor", "valor_disponivel", "saving", "quantidade"].includes(nextSort) ? "desc" : "asc");
    setPage(Math.max(1, Number(sp.get("page") ?? 1) || 1));
    setOrigem(sp.get("origem"));
    setAdvancedOpen(["comprador", "valor", "saldo", "modalidade", "grupo", "fornecedor", "carteira", "saving", "mes"].some((key) => sp.get(key)));
  }, [sp]);

  useEffect(() => {
    if (lastWrittenSearch.current === sp.toString()) return;
    sincronizarParametros();
  }, [sp, sincronizarParametros]);

  useEffect(() => {
    const timer = setTimeout(() => setQDebounced(filters.q), 300);
    return () => clearTimeout(timer);
  }, [filters.q]);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(null);
    try {
      const local = await listActiveProcessRows();
      const shared = local.length ? [] : await loadSharePointProcessos();
      const data = normalizeExecutiveProcesses(local.length ? local : shared);
      setAllRows(data);
      setFacets({
        areas: facet(data, (row) => row.area ?? "Não informado"),
        etapas: facet(data, (row) => row.etapa),
        naturezas: facet(data, (row) => row.natureza),
        compradores: facet(data, (row) => row.responsavel),
        modalidades: facet(data, (row) => row.modalidade),
        grupos: facet(data, (row) => row.grupo && row.grupo !== "Não classificado" ? row.grupo : null),
        fornecedores: facet(data, (row) => row.fornecedorPrincipal),
      });
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Erro ao carregar processos locais.");
      setAllRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    carregar();
    const onUpdate = () => carregar();
    window.addEventListener(STATIC_DATA_EVENT, onUpdate);
    return () => window.removeEventListener(STATIC_DATA_EVENT, onUpdate);
  }, [carregar]);

  const effectiveFilters = useMemo(() => ({ ...filters, q: qDebounced }), [filters, qDebounced]);
  const filteredBase = useMemo(() => filterExecutiveProcesses(allRows ?? [], effectiveFilters), [allRows, effectiveFilters]);
  const filteredRows = useMemo(() => sortExecutiveProcesses(filteredBase, sort, dir), [filteredBase, sort, dir]);
  const summary = useMemo(() => summarizeExecutiveProcesses(filteredRows, effectiveFilters), [filteredRows, effectiveFilters]);
  const total = filteredRows.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const activePage = Math.min(page, totalPages);
  const rows = useMemo(() => filteredRows.slice((activePage - 1) * pageSize, activePage * pageSize), [filteredRows, activePage, pageSize]);
  const filtrosAtivos = activeExecutiveFilterCount(effectiveFilters);
  const semBase = !loading && allRows !== null && allRows.length === 0;
  const mesOptions = useMemo(() => monthFilterOptions(allRows ?? []), [allRows]);

  useEffect(() => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(effectiveFilters)) {
      const defaultValue = EMPTY_EXECUTIVE_FILTERS[key as keyof ExecutiveFilters];
      if (value !== defaultValue) params.set(key, value);
    }
    if (sort !== "prazo") params.set("sort", sort);
    if (dir !== "asc") params.set("dir", dir);
    if (page > 1) params.set("page", String(page));
    if (origem) params.set("origem", origem);
    const prefix = window.location.pathname.includes("/processos") ? window.location.pathname.split("/processos")[0] : "";
    const query = params.toString();
    lastWrittenSearch.current = query;
    window.history.replaceState(null, "", `${prefix}/processos/${query ? `?${query}` : ""}`);
  }, [effectiveFilters, sort, dir, page, origem]);

  function setFilter<K extends keyof ExecutiveFilters>(key: K, value: ExecutiveFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }

  function aplicarRecorte(next: ExecutiveFilters, nextSort = "prazo", nextDir: "asc" | "desc" = "asc", nextOrigem: string | null = null) {
    setFilters(next);
    setQDebounced(next.q);
    setSort(nextSort);
    setDir(nextDir);
    setOrigem(nextOrigem);
    setPage(1);
    if (next.saldo !== "todos" || next.saving !== "todos" || next.carteira !== "todas") setAdvancedOpen(true);
  }

  function limparFiltros() {
    aplicarRecorte({ ...EMPTY_EXECUTIVE_FILTERS });
  }

  function filtrarRelacionados(row: ExecutiveProcess) {
    aplicarRecorte({ ...EMPTY_EXECUTIVE_FILTERS, q: relatedProcessQuery(row) }, "prazo", "asc", "processo");
    setDetalhe(null);
  }

  function alternarOrdenacao(column: string) {
    if (sort === column) setDir((current) => current === "asc" ? "desc" : "asc");
    else {
      setSort(column);
      setDir(["valor", "valor_disponivel", "saving", "quantidade"].includes(column) ? "desc" : "asc");
    }
    setPage(1);
  }

  function exportar() {
    const max = 5000;
    const data = filteredRows.slice(0, max);
    const body = data.map((row) => [
      row.numero, row.ariba ?? "", row.cw.join(" / "), row.natureza, row.objeto, row.area,
      row.fornecedor ?? "", row.responsavel ?? "", row.gestor ?? "", row.grupo ?? "", row.etapa ?? "",
      SITUACAO_LABEL[row.situacaoExecutiva], row.data_inicio ?? "", row.data_fim ?? "", row.quantidade ?? "",
      row.valor ?? "", row.valorDisponivel, row.savingMapeado, row.tipoDocSap ?? "", row.modalidade ?? "",
      row.status_renovacao ?? "", row.observacao ?? "", row.link ?? "", row.file_name, fmtDateTime(row.imported_at),
    ]);
    if (filteredRows.length > max) body.push([`AVISO: exportação limitada a ${max.toLocaleString("pt-BR")} linhas. Aplique mais filtros para exportar o restante.`]);
    const csv = buildCsv([
      "Nº processo", "Projeto Ariba", "CW", "Natureza", "Objeto", "Área", "Fornecedor", "Comprador", "Gestor", "Categoria", "Etapa",
      "Régua Giro", "Abertura", "Prazo/Vigência", "Qtd. itens", "Valor (R$)", "Saldo disponível (R$)", "Saving (R$)",
      "Tipo documento SAP", "Modalidade", "Status Renovação", "Observações", "Link", "Arquivo de origem", "Importado em",
    ], body);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `giro-de-atas-processos-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const activeChips = filterChips(effectiveFilters);

  return (
    <>
      <PageHeader
        overline="Visão Analítica & Governança"
        title="Processos, Vigência e Saldo de Atas"
        description="Consulte toda a base por contrato, CW, Ariba, fornecedor, comprador, prazo, saldo e alertas executivos. Clique em um processo para abrir seus detalhes e vínculos."
        actions={
          <>
            <button type="button" onClick={exportar} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[13.5px] font-semibold text-navy-800 transition-colors hover:bg-navy-50" data-no-print>
              <Download size={15} aria-hidden="true" /><span className="hidden sm:inline">Exportar CSV</span><span className="sm:hidden">CSV</span>
            </button>
            <button type="button" onClick={() => window.print()} className="hidden min-h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-[13.5px] font-semibold text-navy-800 transition-colors hover:bg-navy-50 sm:inline-flex" data-no-print>
              <Printer size={15} aria-hidden="true" />Imprimir
            </button>
          </>
        }
      />

      <section aria-label="Filtros executivos" className="card mb-4 overflow-hidden" data-no-print>
        <div className="border-b border-line px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[13px] font-bold text-navy-900"><ListFilter size={16} aria-hidden="true" /> Recortes rápidos</div>
            <button type="button" onClick={() => setAdvancedOpen((open) => !open)} className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-[12px] font-semibold text-navy-800 hover:bg-navy-50" aria-expanded={advancedOpen}>
              <SlidersHorizontal size={13} aria-hidden="true" />{advancedOpen ? "Ocultar filtros avançados" : "Filtros avançados"}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Alertas rápidos">
            {QUICK_ALERTS.map((alert) => (
              <button
                key={alert.key}
                type="button"
                onClick={() => setFilter("alerta", alert.key)}
                aria-pressed={filters.alerta === alert.key}
                className={clsx(
                  "min-h-9 rounded-full border px-3.5 text-[12px] font-semibold transition-colors",
                  filters.alerta === alert.key ? "border-accent-600 bg-accent-600 text-white" : "border-line bg-surface text-navy-800 hover:border-navy-300 hover:bg-navy-50",
                )}
              >{alert.label}</button>
            ))}
          </div>
        </div>

        <div className="space-y-3 p-4">
          <div className="relative">
            <label htmlFor="f-busca" className="mb-1.5 block text-[12px] font-semibold text-navy-900">Busca livre — contrato, CW, Ariba, objeto ou fornecedor</label>
            <Search size={17} aria-hidden="true" className="pointer-events-none absolute bottom-3.5 left-3.5 text-neutral-500" />
            <input
              id="f-busca" type="search" value={filters.q} onChange={(event) => setFilter("q", event.target.value)}
              placeholder="Ex.: nº do contrato, CW, projeto Ariba, fornecedor ou objeto…"
              className="min-h-11 w-full rounded-xl border border-line bg-surface pl-10 pr-10 text-[14px] text-ink placeholder:text-neutral-500 hover:border-navy-300"
            />
            {filters.q && <button type="button" onClick={() => setFilter("q", "")} className="absolute bottom-1.5 right-2 grid h-8 w-8 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-ink" aria-label="Limpar pesquisa"><X size={15} /></button>}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <SelectFiltro id="f-area" label="Área" value={filters.area} onChange={(value) => setFilter("area", value)} options={[{ key: "todas", label: "Todas as áreas" }, ...facetOptions(facets?.areas)]} />
            <SelectFiltro id="f-natureza" label="Natureza" value={filters.natureza} onChange={(value) => setFilter("natureza", value)} options={[{ key: "todas", label: "Todas as naturezas" }, ...facetOptions(facets?.naturezas)]} />
            <SelectFiltro id="f-situacao" label="Situação / Régua Giro" value={filters.situacao} onChange={(value) => setFilter("situacao", value)} options={SITUACOES} />
            <SelectFiltro id="f-etapa" label="Etapa" value={filters.etapa} onChange={(value) => setFilter("etapa", value)} options={[{ key: "todas", label: "Todas as etapas" }, ...facetOptions(facets?.etapas)]} />
            <SelectFiltro id="f-ordenar" label="Ordenação executiva" value={`${sort}:${dir}`} onChange={(value) => { const [nextSort, nextDir] = value.split(":"); setSort(nextSort); setDir(nextDir as "asc" | "desc"); setPage(1); }} options={SORTS.map((item) => ({ key: `${item.key}:${item.key === "prazo" ? "asc" : "desc"}`, label: item.label }))} />
          </div>

          {advancedOpen && (
            <div className="grid gap-3 border-t border-line pt-3 sm:grid-cols-2 lg:grid-cols-4">
              <SelectFiltro id="f-comprador" label="Comprador" value={filters.comprador} onChange={(value) => setFilter("comprador", value)} options={[{ key: "todos", label: "Todos os compradores" }, ...facetOptions(facets?.compradores)]} />
              <SelectFiltro id="f-fornecedor" label="Fornecedor" value={filters.fornecedor} onChange={(value) => setFilter("fornecedor", value)} options={[{ key: "todos", label: "Todos os fornecedores" }, ...facetOptions(facets?.fornecedores)]} />
              <SelectFiltro id="f-grupo" label="Categoria / grupo" value={filters.grupo} onChange={(value) => setFilter("grupo", value)} options={[{ key: "todas", label: "Todas as categorias" }, ...facetOptions(facets?.grupos)]} />
              <SelectFiltro id="f-modalidade" label="Modalidade" value={filters.modalidade} onChange={(value) => setFilter("modalidade", value)} options={[{ key: "todas", label: "Todas as modalidades" }, ...modalidadeOptions(facets?.modalidades)]} />
              <SelectFiltro id="f-valor" label="Materialidade" value={filters.valor} onChange={(value) => setFilter("valor", value)} options={VALORES} />
              <SelectFiltro id="f-saldo" label="Saldo e ruptura" value={filters.saldo} onChange={(value) => setFilter("saldo", value)} options={SALDOS} />
              <SelectFiltro id="f-alerta" label="Alerta de governança" value={filters.alerta} onChange={(value) => setFilter("alerta", value)} options={ALERTAS} />
              <SelectFiltro id="f-carteira" label="Carteira dos cards" value={filters.carteira} onChange={(value) => setFilter("carteira", value)} options={[{ key: "todas", label: "Todas as carteiras" }, { key: "concluidas", label: "Concluídas válidas" }, { key: "a_vencer", label: "A vencer / renovar" }, { key: "vencidas", label: "Vencidas sem ação" }]} />
              <SelectFiltro id="f-saving" label="Saving" value={filters.saving} onChange={(value) => setFilter("saving", value)} options={[{ key: "todos", label: "Com ou sem saving" }, { key: "com", label: "Somente com saving mapeado" }]} />
              <SelectFiltro id="f-mes" label="Previsão de conclusão" value={filters.mes} onChange={(value) => setFilter("mes", value)} options={mesOptions} />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] text-ink-soft">{filtrosAtivos > 0 ? `${filtrosAtivos} ${filtrosAtivos === 1 ? "filtro ativo" : "filtros ativos"}` : "Todos os processos das bases ativas"}</p>
            {filtrosAtivos > 0 && <button type="button" onClick={limparFiltros} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-[12.5px] font-semibold text-navy-800 hover:bg-navy-50"><FunnelX size={14} aria-hidden="true" />Limpar filtros</button>}
          </div>
        </div>
      </section>

      {(origem || activeChips.length > 0) && (
        <div className="mb-4 flex flex-wrap items-center gap-2" aria-label="Filtros aplicados" data-no-print>
          {origem && <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-100 px-3 py-1.5 text-[12px] font-bold text-accent-700"><Filter size={12} aria-hidden="true" />{ORIGENS[origem] ?? "Recorte executivo"}</span>}
          {activeChips.map((chip) => (
            <button key={chip.key} type="button" onClick={() => setFilter(chip.key, EMPTY_EXECUTIVE_FILTERS[chip.key])} className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[11.5px] font-semibold text-navy-800 hover:border-danger-300 hover:bg-danger-50" title={`Remover filtro ${chip.label}`}>
              {chip.label}<X size={12} aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {allRows && allRows.length > 0 && (
        <section aria-label="Indicadores do recorte" className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5" data-no-print>
          <SummaryCard icon={<FileStack size={17} />} label="Processos no recorte" value={fmtInt(summary.processos)} detail={`${fmtInt(summary.itens)} ${summary.itemLabel}`} hint="Ver todos os processos" onClick={limparFiltros} />
          <SummaryCard icon={<BadgeDollarSign size={17} />} label="Valor contratado / estimado" value={fmtCurrency(summary.valor)} detail="Materialidade total filtrada" hint="Ordenar por maior valor" onClick={() => { setSort("valor"); setDir("desc"); setPage(1); }} />
          <SummaryCard icon={<PackageCheck size={17} />} label="Saldo vigente disponível" value={fmtCurrency(summary.saldo)} detail={`${fmtInt(summary.comItensEsgotados)} ata(s) com item esgotado`} hint="Filtrar processos com saldo" tone="ok" onClick={() => aplicarRecorte({ ...effectiveFilters, saldo: "com_saldo" }, "valor_disponivel", "desc", "saldo-executivo")} />
          <SummaryCard icon={<BadgeDollarSign size={17} />} label="Saving mapeado" value={fmtCurrency(summary.saving)} detail="Economia registrada na base" hint="Filtrar e ordenar por saving" tone="info" onClick={() => aplicarRecorte({ ...effectiveFilters, saving: "com" }, "saving", "desc", "saving-executivo")} />
          <SummaryCard icon={<TimerReset size={17} />} label="Termômetro de prazo" value={`${fmtInt(summary.criticos)} críticos`} detail={`${fmtInt(summary.janela16a100)} na janela 16–100d`} hint="Filtrar críticos imediatos" tone="danger" onClick={() => aplicarRecorte({ ...effectiveFilters, alerta: "criticos" }, "prazo", "asc", "atalho-criticos")} />
        </section>
      )}

      <p aria-live="polite" role="status" className="mb-3 text-[13px] font-medium text-ink-soft">
        {loading ? "Carregando processos…" : erro ? "Erro ao carregar processos." : total === 0 ? "Nenhum processo encontrado." : `Exibindo ${fmtInt(total)} de ${fmtInt(allRows?.length ?? 0)} registros · ${SORTS.find((item) => item.key === sort)?.label ?? "Ordenação personalizada"}.`}
      </p>

      {erro ? (
        <div className="card flex flex-col items-center gap-3 border-danger-600/30 p-10 text-center" role="alert">
          <CircleAlert size={28} className="text-danger-600" aria-hidden="true" /><p className="text-[14.5px] font-semibold text-danger-700">{erro}</p>
          <button type="button" onClick={carregar} className="btn-brand min-h-10 rounded-xl px-4 text-[13.5px] font-semibold">Tentar novamente</button>
        </div>
      ) : loading && allRows === null ? (
        <div className="card space-y-2.5 p-4" aria-busy="true" aria-label="Carregando">{Array.from({ length: 6 }).map((_, index) => <div key={index} className="skeleton h-14 w-full" />)}</div>
      ) : semBase ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
          <FileStack size={30} className="text-navy-400" aria-hidden="true" /><h2 className="font-display text-[17px] font-bold text-navy-950">Nenhuma base ativa no momento</h2>
          <p className="max-w-md text-[13.5px] leading-relaxed text-ink-soft">Importe a pasta consolidada na página <Link href="/importar" className="font-semibold text-navy-700 underline underline-offset-2">Importar</Link> para pesquisar processos.</p>
        </div>
      ) : total === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
          <Search size={30} className="text-navy-400" aria-hidden="true" /><h2 className="font-display text-[17px] font-bold text-navy-950">Nenhum resultado para os filtros aplicados</h2>
          <p className="max-w-md text-[13.5px] leading-relaxed text-ink-soft">Revise a combinação de filtros ou limpe o recorte para restaurar todos os processos.</p>
          <button type="button" onClick={limparFiltros} className="mt-1 inline-flex min-h-10 items-center gap-2 rounded-xl border border-line px-4 text-[13.5px] font-semibold text-navy-800 hover:bg-navy-50"><FunnelX size={15} />Limpar filtros</button>
        </div>
      ) : (
        <>
          <div className={clsx("card hidden overflow-hidden lg:block", loading && "opacity-60")}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1260px] text-[12.5px]">
                <caption className="sr-only">Processos das bases ativas — {fmtInt(total)} resultados</caption>
                <thead><tr className="border-b border-line bg-navy-50/60 text-left">
                  <Th col="numero" label="Nº / Etapa / SAP" sort={sort} dir={dir} onSort={alternarOrdenacao} />
                  <Th col="objeto" label="Objeto / Categoria / Fornecedor" sort={sort} dir={dir} onSort={alternarOrdenacao} className="min-w-[280px]" />
                  <Th col="area" label="Célula" sort={sort} dir={dir} onSort={alternarOrdenacao} />
                  <Th col="responsavel" label="Comprador / Saldo" sort={sort} dir={dir} onSort={alternarOrdenacao} />
                  <Th col="data_fim" label="Prazo" sort={sort} dir={dir} onSort={alternarOrdenacao} />
                  <Th col="situacao" label="Régua Giro" sort={sort} dir={dir} onSort={alternarOrdenacao} />
                  <Th col="valor" label="Valor / Saldo R$" sort={sort} dir={dir} onSort={alternarOrdenacao} className="text-right" />
                  <th scope="col" className="px-3 py-3"><span className="sr-only">Ações</span></th>
                </tr></thead>
                <tbody>{rows.map((row) => <ProcessTableRow key={row.id} row={row} onDetails={() => setDetalhe(row)} />)}</tbody>
              </table>
            </div>
          </div>

          <ul className={clsx("space-y-3 lg:hidden", loading && "opacity-60")} aria-label="Lista de processos">
            {rows.map((row) => <ProcessMobileCard key={row.id} row={row} onDetails={() => setDetalhe(row)} />)}
          </ul>

          <nav className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-label="Paginação dos resultados" data-no-print>
            <div className="flex items-center gap-2 text-[13px] text-ink-soft"><label htmlFor="f-tamanho">Por página:</label>
              <select id="f-tamanho" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="min-h-9 rounded-lg border border-line bg-surface px-2 font-semibold text-ink">{[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}</select>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" disabled={activePage <= 1 || loading} onClick={() => setPage((current) => Math.max(1, Math.min(current, totalPages) - 1))} className="min-h-10 rounded-xl border border-line bg-surface px-4 text-[13px] font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-40">Anterior</button>
              <span className="tnum px-1 text-[13px] text-ink-soft">Página {fmtInt(activePage)} de {fmtInt(totalPages)}</span>
              <button type="button" disabled={activePage >= totalPages || loading} onClick={() => setPage((current) => Math.min(totalPages, Math.min(current, totalPages) + 1))} className="min-h-10 rounded-xl border border-line bg-surface px-4 text-[13px] font-semibold text-navy-800 hover:bg-navy-50 disabled:opacity-40">Próxima</button>
            </div>
          </nav>
          <p className="mt-2 text-[12px] text-ink-soft" data-no-print>A exportação inclui todo o recorte filtrado, sem depender da paginação.</p>
        </>
      )}

      <DetalheDialog row={detalhe} onClose={() => setDetalhe(null)} onFilterRelated={filtrarRelacionados} />
    </>
  );
}
