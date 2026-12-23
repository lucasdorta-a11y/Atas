import type { ReactNode } from "react";
import Link from "next/link";
import { fmtCurrency, fmtDate, fmtInt } from "@/lib/format";
import { areaStyle } from "@/components/ui";
import type { SnapshotArea, SnapshotStatusAtasArea, SnapshotStatusRenovacaoLinha } from "@/lib/dashboard-snapshot";
import { processoContratoHref } from "@/lib/process-links";

const AREAS: SnapshotArea[] = ["INDIRETOS", "DIRETOS", "CAPEX"];

export function StatusAtas({
  areas,
  referencia,
  areasVisiveis = AREAS,
}: {
  areas: Record<SnapshotArea, SnapshotStatusAtasArea | null>;
  referencia: string | null;
  areasVisiveis?: SnapshotArea[];
}) {
  return (
    <div className="space-y-6">
      {areasVisiveis.map((area) => {
        const status = areas[area];
        const style = areaStyle(area);
        return (
          <div key={area} className="space-y-3" data-slide={`Status das atas — ${area}`}>
            <div className={`w-full rounded-lg px-4 py-2 text-center text-[16px] font-bold uppercase tracking-wide ${style.band}`}>
              {area}
            </div>
            {status ? <StatusArea status={status} referencia={referencia} /> : (
              <div className="card border-dashed px-5 py-6 text-center text-[13px] text-ink-soft">
                <strong className="text-navy-900">{area}</strong> — bloco não encontrado na aba de status/renovações.
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function StatusArea({ status, referencia }: { status: SnapshotStatusAtasArea; referencia: string | null }) {
  const renovacoes = status.layout === "renovacoes"
    || status.totalRenovar !== null
    || status.emAndamento !== null;
  return renovacoes
    ? <StatusRenovacoesArea status={status} />
    : <StatusCarteiraArea status={status} referencia={referencia} />;
}

function ContratoLink({ contrato, area }: { contrato: string; area: SnapshotArea }) {
  if (!contrato) return <>—</>;
  return (
    <Link
      href={processoContratoHref(contrato, area)}
      className="tnum font-semibold text-accent-700 underline decoration-accent-300 underline-offset-2 hover:text-accent-800"
      title={`Abrir ${contrato} em Processos`}
    >
      {contrato}
    </Link>
  );
}

function diasLabel(dias: number | null | undefined) {
  if (dias === null || dias === undefined || Number.isNaN(dias)) return null;
  if (dias < 0) return <span className="font-semibold text-danger-700">{dias} dias</span>;
  return <span className="text-ink-soft">{dias} d</span>;
}

function StatusRenovacoesArea({ status }: { status: SnapshotStatusAtasArea }) {
  const totalCarteira = status.total ?? status.totalRenovar;
  const tiles = [
    { label: "TOTAL NA CARTEIRA", value: totalCarteira, tone: "bg-navy-50 border-navy-200 text-navy-800" },
    { label: "VENCIDAS (TOTAL)", value: status.vencidas, tone: "bg-danger-100/70 border-danger-100 text-danger-700" },
    { label: "ATÉ 15 DIAS", value: status.ate15, tone: "bg-warn-100/70 border-warn-100 text-warn-700" },
    { label: "EM ANDAMENTO", value: status.emAndamento, tone: "bg-accent-50 border-accent-200 text-accent-800" },
    { label: "CONCLUÍDAS", value: status.concluidas ?? null, tone: "bg-ok-100/70 border-ok-100 text-ok-700" },
    { label: "FECHADAS", value: status.fechadas ?? null, tone: "bg-navy-100 border-navy-200 text-navy-800" },
  ];
  const base = status.baseDate;
  const andamento = status.emAndamentoLista ?? [];
  const renovadas = status.concluidasLista ?? [];
  const pendentes = status.vencidasPendentes ?? [];
  const naoRenovadas = status.vencidasNaoRenovadas ?? [];

  return (
    <section className="card overflow-hidden" aria-label={`Status de renovações — ${status.area}`}>
      <div className="border-b border-line px-5 py-4">
        <h3 className="text-[20px] font-sans font-semibold leading-tight text-navy-900">
          {status.titulo ?? `${status.area} | Status de Renovações`}
        </h3>
        <p className="mt-1 text-[12.5px] text-ink-soft">
          {status.subtitulo ?? "Carteira em alerta de 100 dias | Atas a renovar"}
          {base && !status.subtitulo?.includes("Base:") ? ` | Base: ${fmtDate(base)}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-px border-b border-line bg-line sm:grid-cols-3 lg:grid-cols-6">
        {tiles.map((tile) => (
          <div key={tile.label} className={`bg-surface px-3 py-4 text-center ${tile.tone}`}>
            <p className="text-[10.5px] font-bold uppercase leading-tight tracking-wide text-ink-soft">{tile.label}</p>
            <p className="tnum mt-2 text-[26px] font-bold leading-none">{fmtInt(tile.value)}</p>
          </div>
        ))}
      </div>

      <div className="space-y-5 p-5">
        <div>
          <h4 className="text-[16px] font-semibold text-navy-900">Prioridade | Vencimentos nos próximos 15 dias</h4>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-[12px]">
              <thead className="bg-navy-800 text-[10.5px] font-bold uppercase tracking-wide text-white">
                <tr>
                  <th className="px-3 py-2">CONTRATO SAP</th>
                  <th className="px-3 py-2">VENCIMENTO</th>
                  <th className="px-3 py-2">COMPRADOR(A)</th>
                  <th className="px-3 py-2">MODALIDADE</th>
                  <th className="px-3 py-2">VALOR CONTRATUAL</th>
                  <th className="px-3 py-2">ATENÇÃO</th>
                  <th className="px-3 py-2">STATUS CW</th>
                  <th className="px-3 py-2">RESULTADO</th>
                  <th className="px-3 py-2">DECISÃO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {status.prioridades.length === 0 ? (
                  <tr><td colSpan={9} className="px-3 py-5 text-center text-ink-soft">Nenhuma ata nesta situação.</td></tr>
                ) : status.prioridades.map((item, index) => (
                  <tr key={`${item.contrato}-${index}`}>
                    <td className="px-3 py-2"><ContratoLink contrato={item.contrato} area={status.area} /></td>
                    <td className="px-3 py-2">{fmtDate(item.vencimento)}</td>
                    <td className="px-3 py-2">{item.comprador ?? "—"}</td>
                    <td className="px-3 py-2">{item.modalidade ?? "—"}</td>
                    <td className="tnum px-3 py-2">{fmtCurrency(item.valorContrato)}</td>
                    <td className="px-3 py-2">{item.atencao ?? "—"}</td>
                    <td className="px-3 py-2">{item.statusCW ?? "—"}</td>
                    <td className="px-3 py-2">{item.resultado ?? "—"}</td>
                    <td className="px-3 py-2">{item.decisao ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <RenovacaoBloco titulo={`EM ANDAMENTO (${andamento.length})`} tom="navy" vazio={andamento.length === 0}>
          <table className="w-full min-w-[640px] text-left text-[12px]">
            <thead className="bg-navy-800 text-[10.5px] font-bold uppercase text-white">
              <tr>
                <th className="px-3 py-2">CONTRATO</th>
                <th className="px-3 py-2">FORNECEDOR</th>
                <th className="px-3 py-2">COMPRADOR(A)</th>
                <th className="px-3 py-2">RESULTADO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {andamento.map((item) => (
                <tr key={item.contrato}>
                  <td className="px-3 py-2"><ContratoLink contrato={item.contrato} area={status.area} /></td>
                  <td className="px-3 py-2">{item.fornecedor ?? "—"}</td>
                  <td className="px-3 py-2">{item.comprador ?? "—"}</td>
                  <td className="px-3 py-2">{item.resultado ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </RenovacaoBloco>

        <RenovacaoBloco titulo={`CONCLUÍDAS | RENOVADAS (${renovadas.length})`} tom="ok">
          <table className="w-full min-w-[640px] text-left text-[12px]">
            <thead className="bg-navy-800 text-[10.5px] font-bold uppercase text-white">
              <tr>
                <th className="px-3 py-2">CONTRATO</th>
                <th className="px-3 py-2">FORNECEDOR</th>
                <th className="px-3 py-2">COMPRADOR(A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {renovadas.length === 0 ? (
                <tr><td colSpan={3} className="px-3 py-4 text-ink-soft">Nenhuma ata nesta situação.</td></tr>
              ) : renovadas.map((item) => (
                <tr key={item.contrato}>
                  <td className="px-3 py-2"><ContratoLink contrato={item.contrato} area={status.area} /></td>
                  <td className="px-3 py-2">{item.fornecedor ?? "—"}</td>
                  <td className="px-3 py-2">{item.comprador ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </RenovacaoBloco>

        <RenovacaoBloco titulo={`VENCIDAS | STATUS PENDENTE (${pendentes.length})`} tom="danger">
          <PendentesTabela rows={pendentes} area={status.area} />
        </RenovacaoBloco>

        <RenovacaoBloco titulo={`VENCIDAS | NÃO RENOVADAS (CW FECHADO) (${naoRenovadas.length})`} tom="danger">
          <NaoRenovadasTabela rows={naoRenovadas} area={status.area} />
        </RenovacaoBloco>

        {status.notas.length > 0 && (
          <div className="space-y-2">
            {status.notas.map((note) => <p key={note} className="rounded-lg bg-warn-100 px-3 py-2 text-[12.5px] leading-relaxed text-warn-700">{note}</p>)}
          </div>
        )}
      </div>
    </section>
  );
}

function RenovacaoBloco({ titulo, tom, vazio, children }: { titulo: string; tom: "navy" | "ok" | "danger"; vazio?: boolean; children: ReactNode }) {
  const bar = tom === "ok" ? "border-ok-600 text-ok-700" : tom === "danger" ? "border-danger-600 text-danger-700" : "border-navy-700 text-navy-900";
  return (
    <div className={`overflow-hidden rounded-xl border border-line ${tom === "ok" ? "bg-ok-50/40" : tom === "danger" ? "bg-danger-50/30" : "bg-surface"}`}>
      <h4 className={`border-l-4 px-4 py-2.5 text-[14px] font-bold uppercase tracking-wide ${bar}`}>{titulo}</h4>
      {vazio ? <p className="px-4 py-4 text-[12.5px] text-ink-soft">Nenhuma ata nesta situação.</p> : <div className="overflow-x-auto">{children}</div>}
    </div>
  );
}

function PendentesTabela({ rows, area }: { rows: SnapshotStatusRenovacaoLinha[]; area: SnapshotArea }) {
  if (rows.length === 0) return <p className="px-4 py-4 text-[12.5px] text-ink-soft">Nenhuma ata nesta situação.</p>;
  return (
    <table className="w-full min-w-[920px] text-left text-[12px]">
      <thead className="bg-navy-800 text-[10.5px] font-bold uppercase text-white">
        <tr>
          <th className="px-3 py-2">CONTRATO</th>
          <th className="px-3 py-2">FORNECEDOR</th>
          <th className="px-3 py-2">COMPRADOR(A)</th>
          <th className="px-3 py-2">VENCIMENTO</th>
          <th className="px-3 py-2">STATUS CW</th>
          <th className="px-3 py-2">RESULTADO</th>
          <th className="px-3 py-2">MODALIDADE</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line/70">
        {rows.map((item) => (
          <tr key={item.contrato}>
            <td className="px-3 py-2"><ContratoLink contrato={item.contrato} area={area} /></td>
            <td className="px-3 py-2">{item.fornecedor ?? "—"}</td>
            <td className="px-3 py-2">{item.comprador ?? "—"}</td>
            <td className="px-3 py-2">{fmtDate(item.vencimento)} {diasLabel(item.dias)}</td>
            <td className="px-3 py-2">{item.statusCW ?? "—"}</td>
            <td className="px-3 py-2">{item.resultado ?? "—"}</td>
            <td className="px-3 py-2">
              {item.modalidade ?? "—"}
              {item.atencao ? <span className="ml-2 inline-flex rounded-full bg-warn-100 px-2 py-0.5 text-[10px] font-bold uppercase text-warn-800">⚠ {item.atencao}</span> : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function NaoRenovadasTabela({ rows, area }: { rows: SnapshotStatusRenovacaoLinha[]; area: SnapshotArea }) {
  if (rows.length === 0) return <p className="px-4 py-4 text-[12.5px] text-ink-soft">Nenhuma ata nesta situação.</p>;
  return (
    <table className="w-full min-w-[920px] text-left text-[12px]">
      <thead className="bg-navy-800 text-[10.5px] font-bold uppercase text-white">
        <tr>
          <th className="px-3 py-2">CONTRATO</th>
          <th className="px-3 py-2">FORNECEDOR</th>
          <th className="px-3 py-2">COMPRADOR(A)</th>
          <th className="px-3 py-2">VENCIMENTO</th>
          <th className="px-3 py-2">STATUS</th>
          <th className="px-3 py-2">MOTIVO RESUMIDO</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line/70">
        {rows.map((item) => (
          <tr key={item.contrato}>
            <td className="px-3 py-2"><ContratoLink contrato={item.contrato} area={area} /></td>
            <td className="px-3 py-2">{item.fornecedor ?? "—"}</td>
            <td className="px-3 py-2">{item.comprador ?? "—"}</td>
            <td className="px-3 py-2">{fmtDate(item.vencimento)} {diasLabel(item.dias)}</td>
            <td className="px-3 py-2">{item.resultado ?? item.statusCW ?? "—"}</td>
            <td className="px-3 py-2 text-ink-soft">{item.motivo || "—"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function StatusCarteiraArea({ status, referencia }: { status: SnapshotStatusAtasArea; referencia: string | null }) {
  const tiles = [
    ["TOTAL", status.total],
    ["VIGENTES", status.vigentes],
    ["VENCIDAS", status.vencidas],
    ["ATÉ 15 DIAS", status.ate15],
    ["16 A 30 DIAS", status.de16a30],
    ["A RENOVAR", status.aRenovar],
  ] as const;
  const base = status.baseDate ?? referencia;

  return (
    <section className="card overflow-hidden" aria-label={`Status das atas — ${status.area}`}>
      <div className="border-b border-line px-5 py-4">
        <h3 className="text-[20px] font-sans font-semibold leading-tight text-navy-900">
          {status.titulo ?? `${status.area} | Status das Atas`}
        </h3>
        <p className="mt-1 text-[12.5px] text-ink-soft">
          {status.subtitulo ?? "Carteira da área e ações prioritárias"}{base ? ` · base ${fmtDate(base)}` : ""}
        </p>
      </div>
      <div className="grid grid-cols-2 divide-x divide-y divide-line sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {tiles.map(([label, value]) => (
          <div key={label} className="px-3 py-4 text-center">
            <p className="tnum text-[22px] font-bold text-navy-950">{fmtInt(value)}</p>
            <p className="mt-1 text-[10.5px] font-bold uppercase leading-tight text-ink-soft">{label}</p>
          </div>
        ))}
      </div>
      {(status.prioridades.length > 0 || status.carteira.length > 0 || status.notas.length > 0) && (
        <div className="grid gap-5 border-t border-line p-5 lg:grid-cols-2">
          {status.prioridades.length > 0 && (
            <div>
              <h4 className="text-[12px] font-bold uppercase tracking-[0.07em] text-navy-900">Prioridades de vencimento</h4>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[360px] text-[12px]">
                  <thead className="bg-navy-50 text-left text-ink-soft">
                    <tr><th className="px-2 py-2">CONTRATO SAP</th><th className="px-2 py-2">VENCIMENTO</th><th className="px-2 py-2">COMPRADOR(A)</th></tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {status.prioridades.map((item, index) => (
                      <tr key={`${item.contrato}-${index}`}><td className="tnum px-2 py-2 font-semibold">{item.contrato}</td><td className="px-2 py-2">{fmtDate(item.vencimento)}</td><td className="px-2 py-2">{item.comprador ?? "—"}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {status.carteira.length > 0 && (
            <div>
              <h4 className="text-[12px] font-bold uppercase tracking-[0.07em] text-navy-900">Carteira por comprador(a)</h4>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[360px] text-[12px]">
                  <thead className="bg-navy-50 text-left text-ink-soft">
                    <tr><th className="px-2 py-2">COMPRADOR(A)</th><th className="px-2 py-2">VIG.</th><th className="px-2 py-2">VENC.</th><th className="px-2 py-2">A RENOVAR</th><th className="px-2 py-2">TOTAL</th></tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {status.carteira.map((item) => (
                      <tr key={item.comprador}><td className="px-2 py-2 font-semibold">{item.comprador}</td><td className="tnum px-2 py-2">{fmtInt(item.vigentes)}</td><td className="tnum px-2 py-2">{fmtInt(item.vencidas)}</td><td className="tnum px-2 py-2">{fmtInt(item.aRenovar)}</td><td className="tnum px-2 py-2">{fmtInt(item.total)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          {status.notas.length > 0 && (
            <div className="lg:col-span-2 space-y-2">
              {status.notas.map((note) => <p key={note} className="rounded-lg bg-warn-100 px-3 py-2 text-[12.5px] leading-relaxed text-warn-700">{note}</p>)}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
