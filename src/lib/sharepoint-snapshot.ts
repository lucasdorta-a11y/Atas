import type { DashboardSnapshotPayload } from "@/lib/dashboard-snapshot";

export interface SharePointSnapshotDocument {
  schemaVersion: 1;
  kind: "giro-snapshot";
  generatedAt: string;
  snapshot: DashboardSnapshotPayload;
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
      return candidate as DashboardSnapshotPayload;
    }
  }
  return null;
}

async function fetchSnapshot(url: string): Promise<DashboardSnapshotPayload | null> {
  const response = await fetch(url, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!response.ok) return null;
  return unwrapSnapshot(await response.json());
}

/**
 * 1) URL pública/protegida (NEXT_PUBLIC_SHAREPOINT_JSON_URL)
 * 2) Function do Cloudflare `/api/giro-dados` (KV ou proxy)
 * No GitHub Pages estático a rota /api não existe — cai no IndexedDB.
 */
export async function loadSharePointSnapshot(): Promise<DashboardSnapshotPayload | null> {
  if (typeof window === "undefined") return null;
  const direct = sharePointSnapshotUrl();
  if (direct) {
    try {
      const snapshot = await fetchSnapshot(direct);
      if (snapshot) return snapshot;
    } catch {
      /* tenta a API abaixo */
    }
  }
  const base = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
  try {
    return await fetchSnapshot(`${base}/api/giro-dados`);
  } catch {
    return null;
  }
}
