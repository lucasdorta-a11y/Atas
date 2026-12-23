import type { DashboardSnapshotPayload } from "@/lib/dashboard-snapshot";
import { situacaoPrazo, type GiroProcessMetadata } from "@/lib/domain";
import type { ProcessRow } from "@/lib/static-store";

export interface SharePointSnapshotDocument {
  schemaVersion: 1;
  kind: "giro-snapshot" | "giro-dados";
  generatedAt: string;
  snapshot: DashboardSnapshotPayload;
  processos?: unknown[];
}

export function sharePointSnapshotUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_SHAREPOINT_JSON_URL?.trim();
  return configured || null;
}

function unwrapSnapshot(json: unknown): DashboardSnapshotPayload | null {
  if (!json || typeof json !== "object") return null;
  const rec = json as Record<string, unknown>;
  const nested = rec.snapshot;
  const inner = nested && typeof nested === "object" ? (nested as Record<string, unknown>).snapshot : null;
  const candidates = [inner, nested, rec];
  for (const candidate of candidates) {
    if (
      candidate &&
      typeof candidate === "object" &&
      (candidate as DashboardSnapshotPayload).schemaVersion === 2 &&
      (candidate as DashboardSnapshotPayload).coverage
    ) {
      const payload = candidate as DashboardSnapshotPayload;
      const week = rec.previousWeek ?? rec.semanaAnterior ?? (payload as DashboardSnapshotPayload).previousWeek;
      if (week && typeof week === "object" && !payload.previousWeek) {
        payload.previousWeek = week as DashboardSnapshotPayload["previousWeek"];
      }
      return payload;
    }
  }
  return null;
}

function unwrapProcessos(json: unknown): Record<string, unknown>[] {
  if (!json || typeof json !== "object") return [];
  const rec = json as Record<string, unknown>;
  const raw = rec.processos ?? rec.processosJson ?? rec.records;
  if (Array.isArray(raw)) {
    if (raw.length && typeof raw[0] === "string") {
      const merged: Record<string, unknown>[] = [];
      for (const chunk of raw) {
        try {
          const parsed = JSON.parse(String(chunk)) as unknown;
          if (Array.isArray(parsed)) merged.push(...parsed.filter((item) => item && typeof item === "object") as Record<string, unknown>[]);
        } catch {
          /* ignore chunk */
        }
      }
      return merged;
    }
    return raw.filter((item) => item && typeof item === "object") as Record<string, unknown>[];
  }
  return [];
}

function text(value: unknown): string {
  return String(value ?? "").trim();
}

function num(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  const raw = text(value).replace(/\./g, "").replace(",", ".");
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function expandCompactProcessos(
  records: Record<string, unknown>[],
  snapshot: DashboardSnapshotPayload | null,
): ProcessRow[] {
  const reference = snapshot?.referenceDate ?? null;
  const importedAt = snapshot?.capturedAt ?? new Date().toISOString();
  return records.map((rec, index) => {
    const nat = text(rec.nat) || "Contratos Vigentes";
    const snRaw = text(rec.sn);
    const situacaoNorm = snRaw === "concluido" ? "concluido" as const : snRaw === "cancelado" ? "cancelado" as const : null;
    const df = text(rec.df) || null;
    const prazo = situacaoPrazo(situacaoNorm, df);
    const kw = text(rec.kw);
    const cws = kw.match(/CW\d+/gi) ?? [];
    const giro: GiroProcessMetadata = {
      natureza: nat,
      ariba: text(rec.ar) || null,
      cw: cws,
      fornecedorPrincipal: text(rec.fp) || null,
      gestor: text(rec.g) || null,
      grupo: text(rec.gr) || null,
      modalidade: text(rec.m) || null,
      tipoDocSap: text(rec.td) || null,
      saldoStatus: (text(rec.sl) as GiroProcessMetadata["saldoStatus"]) || "na",
      qtdComSaldo: typeof rec.q === "number" && typeof rec.qc === "number" ? Math.max(0, Number(rec.q) - Number(rec.qc)) : undefined,
      qtdConsumidos: num(rec.qc) ?? undefined,
      semContratoSap: rec.sc === 1,
      valorDisponivel: num(rec.vd),
      savingMapeado: num(rec.sv),
      consumo: text(rec.c) || null,
    };
    return {
      id: `kv:${index}:${text(rec.n) || index}`,
      dataset_id: -1,
      area: text(rec.a) || null,
      numero: text(rec.n) || `proc-${index}`,
      objeto: text(rec.o) || "—",
      unidade: null,
      fornecedor: text(rec.f) || null,
      responsavel: text(rec.r) || null,
      etapa: text(rec.e) || null,
      situacao_fonte: text(rec.e) || null,
      situacao_norm: situacaoNorm,
      data_inicio: text(rec.di) || null,
      data_fim: df,
      quantidade: num(rec.q),
      valor: num(rec.v),
      status_consumo: null,
      saving_hist: num(rec.sv),
      saving_prop: null,
      status_renovacao: null,
      data_previsao: df,
      observacao: text(rec.ob) || null,
      link: null,
      source_row: index + 1,
      extra: {
        CW: cws.join(" / "),
        "N° Projeto Ariba": text(rec.ar),
        Gestor: text(rec.g),
        "Grupo de mercadorias": text(rec.gr),
        Modalidade: text(rec.m),
        "Tipo de documento SAP": text(rec.td),
        "Saldo disponível": String(rec.vd ?? ""),
        Consumo: text(rec.c),
      },
      giro,
      dias: prazo.dias,
      situacao: prazo.chave,
      file_name: "Cloudflare KV / giro-dados",
      kind: "outro",
      natureza: nat,
      reference_date: reference,
      imported_at: importedAt,
    };
  });
}

interface GiroBundle {
  snapshot: DashboardSnapshotPayload | null;
  processos: ProcessRow[];
}

let bundleCache: { key: string; at: number; value: GiroBundle } | null = null;

async function fetchJson(url: string): Promise<unknown | null> {
  const response = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return null;
  return response.json();
}

export async function loadGiroSharedBundle(): Promise<GiroBundle> {
  if (typeof window === "undefined") return { snapshot: null, processos: [] };
  const direct = sharePointSnapshotUrl();
  const base = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
  const urls = [direct, `${base}/api/giro-dados`].filter(Boolean) as string[];
  const key = urls.join("|");
  if (bundleCache && bundleCache.key === key && Date.now() - bundleCache.at < 15_000) {
    return bundleCache.value;
  }
  let json: unknown = null;
  for (const url of urls) {
    try {
      json = await fetchJson(url);
      if (json) break;
    } catch {
      /* tenta a próxima */
    }
  }
  const snapshot = unwrapSnapshot(json);
  const processos = expandCompactProcessos(unwrapProcessos(json), snapshot);
  const value = { snapshot, processos };
  bundleCache = { key, at: Date.now(), value };
  return value;
}

export async function loadSharePointSnapshot(): Promise<DashboardSnapshotPayload | null> {
  return (await loadGiroSharedBundle()).snapshot;
}

export async function loadSharePointProcessos(): Promise<ProcessRow[]> {
  return (await loadGiroSharedBundle()).processos;
}
