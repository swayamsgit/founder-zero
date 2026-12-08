// PUT/GET /api/state - cloud backup of the whole app state in Workers KV.
// PUT body: { id: "<client code>", data: {...} }  -> 200 { ok, savedAt }
// GET ?id=<code>  -> 200 { data, savedAt } or 404
const ID_RE = /^[a-z0-9]{20,40}$/;
const MAX_BYTES = 400 * 1024;
const TTL_SECONDS = 60 * 60 * 24 * 120; // backups live 120 days

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}

export async function onRequestPut(context) {
  const { request, env } = context;
  if (!env.FZ_KV) return json({ error: "sync unavailable" }, 503);
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: "bad json" }, 400); }
  const id = String((body && body.id) || "").toLowerCase();
  if (!ID_RE.test(id)) return json({ error: "bad id" }, 400);
  if (!body.data || typeof body.data !== "object") return json({ error: "no data" }, 400);
  const payload = JSON.stringify({ data: body.data, savedAt: Date.now() });
  if (payload.length > MAX_BYTES) return json({ error: "too large" }, 413);
  await env.FZ_KV.put("state:" + id, payload, { expirationTtl: TTL_SECONDS });
  return json({ ok: true, savedAt: Date.now() });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env.FZ_KV) return json({ error: "sync unavailable" }, 503);
  const id = String(new URL(request.url).searchParams.get("id") || "").toLowerCase();
  if (!ID_RE.test(id)) return json({ error: "bad id" }, 400);
  const raw = await env.FZ_KV.get("state:" + id);
  if (!raw) return json({ error: "not found" }, 404);
  return new Response(raw, {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}
