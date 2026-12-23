"use client";

import { useEffect, useRef } from "react";
import clsx from "clsx";
import {
  ArrowDown, ArrowUp, ArrowUpDown, ExternalLink, Filter, X,
} from "lucide-react";
import type { ReactNode } from "react";
import { AreaTag } from "@/components/ui";
import { KIND_LABEL } from "@/lib/domain";
import { fmtCurrency, fmtDate, fmtDateTime, fmtInt, prazoRelativo } from "@/lib/format";
import type { ExecutiveProcess, ExecutiveSituation } from "@/lib/process-executive";
import { formatObservacaoResumo } from "@/lib/observacoes";
import { SITUACAO_LABEL } from "./processos-types";

/* ------------------------------------------------------------------ */
/* Card de indicador                                                   */
/* ------------------------------------------------------------------ */

export function SummaryCard({ icon, label, value, detail, hint, onClick, tone = "navy" }: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
  hint: string;
  onClick: () => void;
  tone?: "navy" | "ok" | "info" | "danger";
}) {
  return (
    <button type="button" onClick={onClick} className="group rounded-2xl border border-line bg-surface p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-navy-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500" title={hint}>
      <span className={clsx("mb-3 inline-grid h-8 w-8 place-items-center rounded-lg", tone === "ok" && "bg-ok-100 text-ok-700", tone === "info" && "bg-navy-100 text-navy-700", tone === "danger" && "bg-danger-100 text-danger-700", tone === "navy" && "bg-navy-100 text-navy-700")} aria-hidden="true">{icon}</span>
      <span className="block text-[10.5px] font-bold uppercase tracking-[0.06em] text-ink-soft">{label}</span>
      <span className={clsx("mt-1 block break-words text-[18px] font-extrabold leading-tight", tone === "ok" && "text-ok-700", tone === "danger" && "text-danger-700", (tone === "navy" || tone === "info") && "text-navy-950")}>{value}</span>
      <span className="mt-1 block text-[11px] leading-snug text-ink-soft">{detail}</span>
      <span className="mt-2 block text-[10.5px] font-semibold text-accent-700 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">{hint} →</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Linha da tabela (desktop)                                          */
/* ------------------------------------------------------------------ */

export function ProcessTableRow({ row, onDetails }: { row: ExecutiveProcess; onDetails: () => void }) {
  return (
    <tr className="border-b border-line/60 align-top transition-colors last:border-0 hover:bg-navy-50/40">
      <td className="px-3 py-3">
        <button type="button" onClick={onDetails} className="text-left font-bold text-navy-800 underline decoration-transparent underline-offset-2 hover:text-accent-700 hover:decoration-current">{row.numero}</button>
        {row.ariba && !row.numero.includes(row.ariba) && <span className="mt-0.5 block text-[10.5px] font-semibold text-navy-600">Ariba {row.ariba}</span>}
        {row.cw.length > 0 && <span className="mt-0.5 block text-[10.5px] text-ink-soft">{row.cw.join(" / ")}</span>}
        <span className="mt-1 block font-semibold text-ink">{row.etapa ?? "—"}</span>
        <span className="mt-0.5 block text-[10px] text-ink-soft">{row.natureza}</span>
        {row.tipoDocSap && <span className={clsx("mt-1.5 inline-flex rounded px-1.5 py-0.5 text-[9.5px] font-bold", row.tipoDocSap === "Por Quantidade" ? "bg-ok-100 text-ok-700" : "bg-warn-100 text-warn-700")}>SAP: {row.tipoDocSap}</span>}
      </td>
      <td className="max-w-[330px] px-3 py-3">
        <span className="font-semibold leading-snug text-ink">{row.objeto}</span>
        {row.grupo && row.grupo !== "Não classificado" && <span className="mt-1.5 inline-flex rounded bg-navy-100 px-2 py-0.5 text-[10px] font-bold text-navy-700">{row.grupo}</span>}
        {row.fornecedor && <span className="mt-1.5 block text-[11px] text-ink"><strong>Fornecedor:</strong> {row.fornecedor} {row.qtdAtasFornecedor >= 2 && <span className="ml-1 rounded-full bg-warn-100 px-1.5 py-0.5 text-[9.5px] font-bold text-warn-700">{row.qtdAtasFornecedor} atas SAP</span>}</span>}
        <span className="mt-1 block text-[10.5px] text-ink-soft">{row.modalidade ?? "Não informada"}{row.data_inicio ? ` · Início: ${fmtDate(row.data_inicio)}` : ""}</span>
      </td>
      <td className="px-3 py-3 text-center"><AreaTag area={row.area} /></td>
      <td className="px-3 py-3">
        <span className="font-semibold text-ink">{row.responsavel ?? "—"}</span>
        {row.gestor && <span className="mt-0.5 block text-[10.5px] text-ink-soft">Gestor: {row.gestor}</span>}
        {row.consumo && <span className="mt-1 block text-[10.5px] font-semibold text-navy-600">{row.consumo}</span>}
        <SaldoBadge row={row} />
      </td>
      <td className="whitespace-nowrap px-3 py-3"><Prazo row={row} /></td>
      <td className="px-3 py-3 text-center">
        <PrazoBadge situacao={row.situacaoExecutiva} />
        {row.observacaoRecente && (
          <p className="mt-1.5 max-w-[280px] text-left text-[10.5px] leading-snug text-ink-soft" title={formatObservacaoResumo(row.observacaoRecente, 400) ?? undefined}>
            {formatObservacaoResumo(row.observacaoRecente, 160)}
          </p>
        )}
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-right">
        <span className="block font-bold text-navy-950">{row.valor !== null ? fmtCurrency(row.valor) : "—"}</span>
        {row.quantidade !== null && <span className="mt-0.5 block text-[10.5px] text-ink-soft">{fmtInt(row.quantidade)} itens</span>}
        {row.valorDisponivel > 0 && <span className="mt-0.5 block text-[10px] font-semibold text-ok-700">Saldo: {fmtCurrency(row.valorDisponivel)}</span>}
        {row.savingMapeado > 0 && <span className="mt-0.5 block text-[10px] font-semibold text-navy-600">Saving: {fmtCurrency(row.savingMapeado)}</span>}
      </td>
      <td className="px-3 py-3"><button type="button" onClick={onDetails} className="min-h-9 rounded-lg border border-line px-3 text-[11.5px] font-semibold text-navy-800 hover:bg-navy-50">Detalhes</button></td>
    </tr>
  );
}

/* ------------------------------------------------------------------ */
/* Cartão mobile                                                      */
/* ------------------------------------------------------------------ */

export function ProcessMobileCard({ row, onDetails }: { row: ExecutiveProcess; onDetails: () => void }) {
  return (
    <li className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><button type="button" onClick={onDetails} className="text-left font-bold text-navy-800">{row.numero}</button><p className="mt-1 text-[13px] font-semibold leading-snug text-ink">{row.objeto}</p>{row.ariba && <p className="mt-1 text-[11px] text-navy-600">Ariba {row.ariba}</p>}</div>
        <div className="shrink-0 text-right">
          <PrazoBadge situacao={row.situacaoExecutiva} />
          {row.observacaoRecente && (
            <p className="mt-1 max-w-[200px] text-[10px] leading-snug text-ink-soft">{formatObservacaoResumo(row.observacaoRecente, 140)}</p>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2"><AreaTag area={row.area} /><span className="rounded-full bg-navy-100 px-2.5 py-1 text-[11px] font-semibold text-navy-700">{row.natureza}</span>{row.tipoDocSap && <span className="rounded-full bg-warn-100 px-2.5 py-1 text-[11px] font-semibold text-warn-700">SAP {row.tipoDocSap}</span>}</div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-[12.5px]">
        <div><dt className="text-[10.5px] font-bold uppercase text-ink-soft">Comprador</dt><dd className="mt-0.5">{row.responsavel ?? "—"}</dd></div>
        <div><dt className="text-[10.5px] font-bold uppercase text-ink-soft">Prazo</dt><dd className="mt-0.5"><Prazo row={row} /></dd></div>
        <div><dt className="text-[10.5px] font-bold uppercase text-ink-soft">Valor</dt><dd className="mt-0.5 font-semibold">{row.valor !== null ? fmtCurrency(row.valor) : "—"}</dd></div>
        <div><dt className="text-[10.5px] font-bold uppercase text-ink-soft">Saldo</dt><dd className="mt-0.5 font-semibold text-ok-700">{row.valorDisponivel > 0 ? fmtCurrency(row.valorDisponivel) : "—"}</dd></div>
      </dl>
      {row.fornecedor && <p className="mt-3 text-[11.5px] text-ink"><strong>Fornecedor:</strong> {row.fornecedor}</p>}
      <button type="button" onClick={onDetails} className="mt-3 min-h-10 w-full rounded-xl border border-line text-[13px] font-semibold text-navy-800 hover:bg-navy-50">Ver detalhes e vínculos</button>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* Componentes auxiliares                                              */
/* ------------------------------------------------------------------ */

export function Prazo({ row }: { row: ExecutiveProcess }) {
  if (!row.data_fim) return <span className="text-neutral-500">—</span>;
  return (
    <><span className="tnum font-semibold text-ink">{fmtDate(row.data_fim)}</span>
      {row.diasExecutivo !== null && row.situacao_norm === null && <span className={clsx("tnum mt-0.5 block text-[10.5px] font-semibold", row.diasExecutivo < 0 ? "text-danger-700" : row.diasExecutivo <= 30 ? "text-warn-700" : "text-ink-soft")}>{prazoRelativo(row.diasExecutivo)}</span>}
    </>
  );
}

export function SaldoBadge({ row }: { row: ExecutiveProcess }) {
  if (row.saldoStatus === "sem_saldo") return <span className="mt-1.5 inline-flex rounded-full bg-danger-100 px-2 py-0.5 text-[10px] font-bold text-danger-700">100% sem saldo</span>;
  if (row.saldoStatus === "parcial") return <span className="mt-1.5 inline-flex rounded-full bg-warn-100 px-2 py-0.5 text-[10px] font-bold text-warn-700">{row.qtdConsumidos} item(ns) sem saldo</span>;
  return null;
}

export function PrazoBadge({ situacao }: { situacao: ExecutiveSituation }) {
  const style = situacao === "vencido" || situacao === "ate_15" ? "bg-danger-100 text-danger-700 border-danger-200"
    : situacao === "16_30" || situacao === "31_60" ? "bg-warn-100 text-warn-700 border-warn-200"
      : situacao === "61_100" ? "bg-purple-100 text-purple-700 border-purple-200"
        : situacao === "acima_100" ? "bg-ok-100 text-ok-700 border-ok-200"
          : situacao === "concluido" ? "bg-navy-100 text-navy-700 border-navy-200" : "bg-neutral-100 text-neutral-600 border-line";
  return <span className={clsx("inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[10.5px] font-bold", style)}>{SITUACAO_LABEL[situacao]}</span>;
}

export function SelectFiltro({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (value: string) => void; options: { key: string; label: string }[] }) {
  const safeOptions = options.some((option) => option.key === value) ? options : [{ key: value, label: value }, ...options];
  return (
    <label htmlFor={id} className="min-w-0 text-[12px] font-semibold text-navy-900"><span className="mb-1.5 block truncate" title={label}>{label}</span>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} className="min-h-10 w-full rounded-xl border border-line bg-surface px-3 text-[12.5px] font-medium text-ink hover:border-navy-300">
        {safeOptions.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}
      </select>
    </label>
  );
}

export function Th({ col, label, sort, dir, onSort, className }: { col: string; label: string; sort: string; dir: "asc" | "desc"; onSort: (column: string) => void; className?: string }) {
  const active = sort === col;
  return (
    <th scope="col" aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined} className={clsx("px-3 py-3", className)}>
      <button type="button" onClick={() => onSort(col)} className={clsx("inline-flex min-h-8 items-center gap-1 rounded-md text-[10.5px] font-bold uppercase tracking-[0.06em]", active ? "text-navy-800" : "text-ink-soft hover:text-navy-800")}>
        {label}{active ? dir === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} /> : <ArrowUpDown size={12} className="opacity-50" />}
      </button>
    </th>
  );
}

/* ------------------------------------------------------------------ */
/* Diálogo de detalhes e vínculos                                      */
/* ------------------------------------------------------------------ */

export function DetalheDialog({ row, onClose, onFilterRelated }: { row: ExecutiveProcess | null; onClose: () => void; onFilterRelated: (row: ExecutiveProcess) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (row && !element.open) {
      element.showModal();
      element.querySelector<HTMLElement>("[data-close]")?.focus();
    } else if (!row && element.open) element.close();
  }, [row]);
  if (!row) return <dialog ref={ref} className="hidden" aria-hidden="true" />;
  const extras = Object.entries(row.extra ?? {});
  return (
    <dialog ref={ref} onClose={onClose} className="max-h-[90dvh] w-[min(780px,94vw)] overflow-hidden rounded-2xl border border-line bg-surface p-0 shadow-[var(--shadow-pop)]" aria-labelledby="detalhe-titulo">
      <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
        <div className="min-w-0"><p className="overline mb-1">Processo {row.numero}</p><h2 id="detalhe-titulo" className="font-display text-[18px] font-bold leading-snug text-navy-950">{row.objeto}</h2></div>
        <button type="button" data-close onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line text-ink hover:bg-neutral-100/60" aria-label="Fechar detalhes"><X size={18} /></button>
      </div>
      <div className="max-h-[calc(90dvh-140px)] overflow-y-auto px-6 py-5" tabIndex={0} role="region" aria-label="Detalhes do processo">
        <div className="mb-4 flex flex-wrap items-center gap-2"><PrazoBadge situacao={row.situacaoExecutiva} /><AreaTag area={row.area} /><span className="rounded-full bg-navy-100 px-2.5 py-1 text-[12px] font-semibold text-navy-700">{row.natureza}</span>{row.etapa && <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-[12px] font-semibold text-neutral-700">{row.etapa}</span>}</div>
        <div className="mb-5 rounded-xl border border-accent-200 bg-accent-50 p-4">
          <p className="text-[12.5px] leading-relaxed text-ink">Abra somente este processo e os registros vinculados pelo mesmo contrato ou projeto Ariba.</p>
          <button type="button" onClick={() => { ref.current?.close(); onFilterRelated(row); }} className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-lg bg-accent-600 px-3.5 text-[12.5px] font-bold text-white hover:bg-accent-700"><Filter size={14} />Filtrar processo e vínculos</button>
        </div>
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          <Field label="Projeto Ariba">{row.ariba ?? "Não informado"}</Field><Field label="CW">{row.cw.length ? row.cw.join(" / ") : "Não informado"}</Field>
          <Field label="Prazo / vigência"><Prazo row={row} /></Field><Field label="Abertura / publicação">{row.data_inicio ? fmtDate(row.data_inicio) : "Não informado"}</Field>
          <Field label="Responsável">{row.responsavel ?? "Não informado"}</Field><Field label="Gestor">{row.gestor ?? "Não informado"}</Field>
          <Field label="Fornecedor">{row.fornecedor ?? "Não informado"}</Field><Field label="Categoria / grupo">{row.grupo ?? "Não informado"}</Field>
          <Field label="Modalidade">{row.modalidade ?? "Não informada"}</Field><Field label="Tipo de documento SAP">{row.tipoDocSap ?? "Não informado"}</Field>
          <Field label="Quantidade de itens">{row.quantidade !== null ? fmtInt(row.quantidade) : "Não informada"}</Field><Field label="Valor estimado"><span className="tnum font-bold">{row.valor !== null ? fmtCurrency(row.valor) : "Não informado"}</span></Field>
          <Field label="Saldo disponível">{fmtCurrency(row.valorDisponivel)}</Field><Field label="Saving mapeado">{fmtCurrency(row.savingMapeado)}</Field>
          <Field label="Itens com saldo">{fmtInt(row.qtdComSaldo)}</Field><Field label="Itens consumidos / sem saldo">{fmtInt(row.qtdConsumidos)}</Field>
          <Field label="Status Renovação">{row.status_renovacao ?? "Não informado"}</Field><Field label="Previsão de Conclusão">{row.data_previsao ? fmtDate(row.data_previsao) : "Não informada"}</Field>
          <Field label="Saving Histórico">{row.saving_hist !== null ? fmtCurrency(row.saving_hist) : "Não informado"}</Field><Field label="Saving Sob Proposta">{row.saving_prop !== null ? fmtCurrency(row.saving_prop) : "Não informado"}</Field>
          {row.link && <Field label="Link"><a href={row.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 break-all font-semibold text-navy-700 underline underline-offset-2">Abrir documento<ExternalLink size={13} /></a></Field>}
        </dl>
        <div className="mt-5">
          <h3 className="text-[12px] font-bold uppercase tracking-[0.08em] text-ink-soft">Observações</h3>
          {row.observacoesHistorico.length === 0 ? (
            <p className="mt-1.5 rounded-xl bg-canvas px-4 py-3 text-[13.5px] leading-relaxed text-ink">Nenhuma observação registrada na base.</p>
          ) : (
            <ol className="mt-2 space-y-2">
              {row.observacoesHistorico.map((event, index) => (
                <li key={`${event.dataLabel}-${index}`} className="rounded-xl border border-line bg-canvas px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-navy-700">{event.dataLabel || "Sem data"}</p>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-ink">{event.texto}</p>
                </li>
              ))}
            </ol>
          )}
        </div>
        {extras.length > 0 && <details className="mt-5"><summary className="cursor-pointer rounded-md text-[13px] font-semibold text-navy-700 underline underline-offset-2">Campos originais da planilha ({extras.length})</summary><dl className="mt-3 space-y-2 rounded-xl border border-line p-4 text-[13px]">{extras.map(([key, value]) => <div key={key} className="grid gap-1 sm:grid-cols-[180px_1fr]"><dt className="font-semibold text-ink-soft">{key}</dt><dd className="break-words text-ink">{value}</dd></div>)}</dl></details>}
        <div className="mt-5 rounded-xl border border-line bg-navy-50/60 px-4 py-3 text-[12.5px] leading-relaxed text-ink-soft">
          <p className="font-semibold text-ink">Origem deste registro</p><p className="mt-0.5">Arquivo <strong className="text-ink">{row.file_name}</strong>{row.source_row ? ` · linha ${fmtInt(row.source_row)} da importação` : ""} · {KIND_LABEL[row.kind as keyof typeof KIND_LABEL] ?? row.kind} · {row.natureza}{row.reference_date ? ` · referência ${fmtDate(row.reference_date)}` : ""} · importada em {fmtDateTime(row.imported_at)}.</p>
        </div>
      </div>
    </dialog>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt className="text-[11.5px] font-bold uppercase tracking-[0.07em] text-ink-soft">{label}</dt><dd className="mt-1 text-[14px] leading-snug text-ink">{children}</dd></div>;
}
