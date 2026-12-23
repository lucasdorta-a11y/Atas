"use client";

import { useState } from "react";
import type { PontoRegua } from "@/lib/inteligencia-gerencial";
import { processoContratoHref } from "@/lib/process-links";
import { fmtDate } from "@/lib/format";

const REGUA = 100;
const DMIN = -180;
const DMAX = 540;

function xOf(dias: number, width: number): number {
  const v = Math.max(DMIN, Math.min(DMAX, dias));
  const p1 = 0.24;
  const p2 = 0.58;
  const f = v <= 0 ? p1 * (v - DMIN) / (0 - DMIN) : v <= REGUA ? p1 + (p2 - p1) * v / REGUA : p2 + (1 - p2) * (v - REGUA) / (DMAX - REGUA);
  return width - 16 - f * (width - 24);
}

export function ReguaVigencia({ pontos }: { pontos: PontoRegua[] }) {
  const width = 1000;
  const height = 210;
  const top = 44;
  const bottom = 34;
  const counts = {
    valida: pontos.filter((p) => p.status === "valida").length,
    avencer: pontos.filter((p) => p.status === "avencer").length,
    vencida: pontos.filter((p) => p.status === "vencida").length,
  };
  const bins = new Map<number, number>();
  const stacked = [...pontos].sort((a, b) => a.dias - b.dias).map((p) => {
    const bin = Math.floor(xOf(p.dias, width) / 7);
    const stack = bins.get(bin) ?? 0;
    bins.set(bin, stack + 1);
    return { ...p, bin, stack };
  });
  const maxStack = Math.max(1, ...bins.values());
  const step = Math.min(7, (height - top - bottom - 8) / maxStack);
  const base = height - bottom - 6;
  const zones = [
    { key: "valida" as const, a: REGUA, b: DMAX, label: "Válidas", fill: "#EDF4F8", count: counts.valida },
    { key: "avencer" as const, a: 0, b: REGUA, label: `A vencer (até ${REGUA} dias)`, fill: "#FFF0DD", count: counts.avencer },
    { key: "vencida" as const, a: DMIN, b: 0, label: "Vencidas", fill: "#FBE7E5", count: counts.vencida },
  ];
  const color = { valida: "#2E7D9A", avencer: "#C47A12", vencida: "#B42318" };
  const [hover, setHover] = useState<{ ponto: typeof stacked[number]; x: number; y: number } | null>(null);

  return (
    <section className="space-y-3" data-slide="Régua de vigência">
      <div>
        <h2 className="text-[20px] font-sans font-semibold leading-tight text-navy-900">Régua de vigência</h2>
        <p className="mt-1 text-[12.5px] text-ink-soft">Passe o mouse na bolinha para ver contrato, vencimento, etapa e a última observação. Clique para abrir em Processos.</p>
      </div>
      <div className="card relative overflow-visible p-4">
        {pontos.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-ink-soft">Nenhuma ata com data de vencimento no recorte atual.</p>
        ) : (
          <div className="relative">
            <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Distribuição das atas por dias até o vencimento">
              {zones.map((zone) => {
                const xa = xOf(zone.a, width);
                const xb = xOf(zone.b, width);
                const x1 = Math.min(xa, xb);
                const x2 = Math.max(xa, xb);
                return (
                  <g key={zone.key}>
                    <rect x={x1} y={top - 30} width={x2 - x1} height={height - bottom - top + 30} fill={zone.fill} />
                    <text x={x1 + 10} y={top - 12} className="fill-navy-900" style={{ fontSize: 13, fontWeight: 600 }}>{zone.label}</text>
                    <text x={x2 - 10} y={top - 12} textAnchor="end" className="fill-ink-soft" style={{ fontSize: 12.5 }}>{zone.count} atas</text>
                  </g>
                );
              })}
              {stacked.map((p) => {
                const cx = xOf(p.dias, width);
                const cy = base - p.stack * step;
                return (
                  <a key={`${p.contrato}-${p.stack}`} href={processoContratoHref(p.contrato)} aria-label={`Contrato ${p.contrato}`}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={hover?.ponto.contrato === p.contrato && hover.ponto.stack === p.stack ? 5 : 3.2}
                      fill={color[p.status]}
                      stroke="#fff"
                      strokeWidth={0.8}
                      onMouseEnter={() => setHover({ ponto: p, x: cx, y: cy })}
                      onMouseLeave={() => setHover(null)}
                    />
                  </a>
                );
              })}
            </svg>
            {hover && (
              <div
                className="pointer-events-none absolute z-20 w-[240px] rounded-xl border border-line bg-surface p-3 text-[12px] shadow-[var(--shadow-pop)]"
                style={{
                  left: `min(${(hover.x / width) * 100}%, calc(100% - 248px))`,
                  top: Math.max(8, (hover.y / height) * 100 - 8) + "%",
                  transform: "translateY(-100%)",
                }}
              >
                <p className="font-bold text-navy-950">{hover.ponto.contrato}</p>
                <p className="mt-1 text-ink"><span className="font-semibold text-ink-soft">Vence: </span>{fmtDate(hover.ponto.vencimento)}</p>
                <p className="mt-0.5 text-ink"><span className="font-semibold text-ink-soft">Etapa: </span>{hover.ponto.etapa || "—"}</p>
                <p className="mt-1 leading-snug text-ink"><span className="font-semibold text-ink-soft">Última obs.: </span>{hover.ponto.observacao || "Sem observação"}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
