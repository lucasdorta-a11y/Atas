import type { QualidadeCard } from "@/lib/inteligencia-gerencial";
import { fmtInt } from "@/lib/format";

export function QualidadeAtualizacao({ cards }: { cards: QualidadeCard[] }) {
  const total = cards.reduce((sum, card) => sum + card.total, 0);
  return (
    <section className="space-y-3" data-slide="Qualidade e disciplina de atualização">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-[20px] font-sans font-semibold leading-tight text-navy-900">Qualidade e disciplina de atualização</h2>
          <p className="mt-1 text-[12.5px] text-ink-soft">Lacunas de preenchimento que comprometem o acompanhamento da carteira.</p>
        </div>
        <span className="rounded-full bg-navy-50 px-3 py-1 text-[12px] font-semibold text-navy-700">{fmtInt(total)} ocorrências</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <article key={card.key} className={`card p-4 ${card.total ? "border-warn-200" : ""}`}>
            <p className="tnum text-[28px] font-bold leading-none text-navy-950">{fmtInt(card.total)}</p>
            <h3 className="mt-2 text-[13px] font-semibold text-navy-900">{card.titulo}</h3>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
              {card.total ? "Exige correção para garantir confiabilidade do acompanhamento." : "Sem ocorrência no recorte atual."}
            </p>
            <p className="mt-3 text-[11.5px] text-ink"><span className="font-semibold text-navy-800">Responsáveis: </span>{card.responsaveis}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
