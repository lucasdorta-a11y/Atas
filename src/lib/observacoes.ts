export interface ObservacaoEvento {
  data: string | null;
  dataLabel: string | null;
  texto: string;
}

/** dd/mm, dd.mm, dd-mm, com ou sem ano */
const DATE_TOKEN = /(\d{1,2}[./-]\d{1,2}(?:[./-]\d{2,4})?)/g;

function toIso(label: string): string | null {
  const match = label.match(/^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2,4}))?$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  let year = match[3] ? Number(match[3]) : new Date().getFullYear();
  if (year < 100) year += 2000;
  if (day < 1 || day > 31 || month < 1 || month > 12) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function dataLabelFromIso(iso: string | null, fallback?: string): string | null {
  if (!iso) return fallback ?? null;
  const [, month, day] = iso.split("-");
  return `${day}/${month}`;
}

function cleanTexto(value: string): string {
  return value.replace(/^[\s,;.\-–—:|]+/, "").replace(/[\s,;.\-–—:|]+$/, "").trim();
}

/** Quebra Observações em ocorrências datadas (mais recente primeiro). Aceita 08.12 e 08/12. */
export function parseObservacoes(raw: string | null | undefined): ObservacaoEvento[] {
  const text = String(raw ?? "").replace(/\u00a0/g, " ").replace(/\r\n?/g, "\n").trim();
  if (!text) return [];
  const matches = [...text.matchAll(DATE_TOKEN)].filter((item) => toIso(item[1]));
  if (matches.length === 0) return [{ data: null, dataLabel: null, texto: text }];

  const events: ObservacaoEvento[] = [];
  const firstIndex = matches[0].index ?? 0;
  if (firstIndex > 0) {
    const preamble = cleanTexto(text.slice(0, firstIndex));
    if (preamble) events.push({ data: null, dataLabel: null, texto: preamble });
  }
  for (let index = 0; index < matches.length; index++) {
    const current = matches[index];
    const start = (current.index ?? 0) + current[0].length;
    const end = index + 1 < matches.length ? (matches[index + 1].index ?? text.length) : text.length;
    const texto = cleanTexto(text.slice(start, end)) || "—";
    const iso = toIso(current[1]);
    events.push({ data: iso, dataLabel: dataLabelFromIso(iso, current[1]), texto });
  }
  events.sort((a, b) => (b.data || "").localeCompare(a.data || "") || (b.dataLabel || "").localeCompare(a.dataLabel || ""));
  return events;
}

export function observacaoRecente(events: ObservacaoEvento[]): ObservacaoEvento | null {
  return events.find((event) => event.data) ?? events[0] ?? null;
}

export function formatObservacaoResumo(event: ObservacaoEvento | null, max = 90): string | null {
  if (!event) return null;
  const stamp = event.dataLabel || dataLabelFromIso(event.data);
  const body = event.texto.length > max ? `${event.texto.slice(0, max).trim()}…` : event.texto;
  return stamp ? `${stamp} · ${body}` : body;
}
