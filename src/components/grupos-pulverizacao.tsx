import type { GrupoPulverizacao } from "@/lib/inteligencia-gerencial";
import { fmtInt, fmtNum } from "@/lib/format";
import clsx from "clsx";

export function GruposPulverizacao({ grupos }: { grupos: GrupoPulverizacao[] }) {
  return (
    <section className="space-y-3" data-slide="Grupos com maior pulverização e concentração">
      <div>
        <h2 className="text-[20px] font-sans font-semibold leading-tight text-navy-900">Grupos com maior pulverização e concentração</h2>
        <p className="mt-1 text-[12.5px] text-ink-soft">Leitura por grupo de mercadorias nas atas vigentes: volume de atas, itens e dependência do fornecedor dominante.</p>
      </div>
      <div className="card overflow-x-auto text-[12px]">
        <table className="w-full min-w-[860px] text-left">
          <thead>
            <tr className="tbl-head text-[11px] font-bold uppercase">
              <th className="px-3 py-2">Grupo de mercadoria</th>
              <th className="px-3 py-2 text-right">Atas</th>
              <th className="px-3 py-2 text-right">Itens</th>
              <th className="px-3 py-2 text-right">Fornec.</th>
              <th className="px-3 py-2 text-right">Compr.</th>
              <th className="px-3 py-2">Fornecedor dominante</th>
              <th className="px-3 py-2">Leitura</th>
              <th className="px-3 py-2">Decisão sugerida</th>
            </tr>
          </thead>
          <tbody className="tbl-body-themed divide-y divide-line">
            {grupos.length === 0 ? (
              <tr><td colSpan={8} className="px-3 py-6 text-center text-ink-soft">Sem grupos de mercadoria na base vigente.</td></tr>
            ) : grupos.map((grupo) => (
              <tr key={grupo.grupo}>
                <td className="px-3 py-2 font-semibold text-navy-950">{grupo.grupo}</td>
                <td className="tnum px-3 py-2 text-right">{fmtInt(grupo.atas)}</td>
                <td className="tnum px-3 py-2 text-right">{fmtInt(grupo.itens)}</td>
                <td className="tnum px-3 py-2 text-right">{fmtInt(grupo.fornecedores)}</td>
                <td className="tnum px-3 py-2 text-right">{fmtInt(grupo.compradores)}</td>
                <td className="px-3 py-2">{grupo.dominante} <span className="text-ink-soft">({fmtNum(grupo.share * 100)}%)</span></td>
                <td className={clsx("px-3 py-2 font-semibold", grupo.leitura.includes("Alta") ? "text-danger-700" : grupo.leitura.includes("relevante") ? "text-warn-700" : "text-ok-700")}>{grupo.leitura}</td>
                <td className="px-3 py-2 text-ink-soft">{grupo.decisao}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
