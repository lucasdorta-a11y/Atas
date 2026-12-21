/**
 * Cloudflare Pages Function — GET /api/giro-dados
 * Bind GIRO_KV (KV, chave "current") e/ou SHAREPOINT_JSON_URL.
 * O export estático do Next não inclui App Router API.
 */
export async function onRequestGet(context) {
  try {
    const kv = context.env.GIRO_KV;
    if (kv && typeof kv.get === "function") {
      const raw = await kv.get("current", { type: "json" });
      if (raw) {
        return Response.json(raw);
      }
    }
    const url = context.env.SHAREPOINT_JSON_URL || context.env.NEXT_PUBLIC_SHAREPOINT_JSON_URL;
    if (url) {
      const upstream = await fetch(url, { headers: { Accept: "application/json" } });
      return new Response(await upstream.text(), {
        status: upstream.status,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }
    return Response.json(
      { error: "Nenhum dado: configure GIRO_KV ou SHAREPOINT_JSON_URL." },
      { status: 404 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return Response.json({ error: message }, { status: 500 });
  }
}
