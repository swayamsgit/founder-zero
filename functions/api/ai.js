// POST /api/ai - proxies chat messages to Google Gemini and returns plain text.
// Body: { messages: [{ role: "user"|"assistant"|"system", content: string }] }
// Per-IP rate limiting and a small in-memory cache protect the free-tier key.
const WINDOW_MS = 60000;
const MAX_PER_WINDOW = 24;
const MAX_BODY = 60 * 1024;
const CACHE_MAX = 120;

const hits = new Map();   // ip -> { count, reset }
const cache = new Map();  // key -> { text, at }

function rateLimited(ip) {
  const now = Date.now();
  let h = hits.get(ip);
  if (!h || now > h.reset) { h = { count: 0, reset: now + WINDOW_MS }; hits.set(ip, h); }
  h.count++;
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (now > v.reset) hits.delete(k);
  }
  return h.count > MAX_PER_WINDOW;
}

function cacheKey(messages) {
  let h = 5381;
  const s = JSON.stringify(messages);
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h);
}

function toContents(messages) {
  const sys = [];
  const contents = [];
  for (const m of messages) {
    const text = String((m && m.content) || "").slice(0, 12000);
    if (!text) continue;
    if (m.role === "system") { sys.push(text); continue; }
    contents.push({ role: m.role === "assistant" ? "model" : "user", parts: [{ text }] });
  }
  if (!contents.length) contents.push({ role: "user", parts: [{ text: "Hello." }] });
  // Gemini wants the first content to come from the user.
  while (contents.length && contents[0].role !== "user") contents.shift();
  return { sys, contents };
}

async function callGemini(env, model, sys, contents) {
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" +
    encodeURIComponent(model) + ":generateContent";
  const body = { contents, generationConfig: { temperature: 0.7, maxOutputTokens: 4096 } };
  if (sys.length) body.systemInstruction = { parts: [{ text: sys.join("\n\n").slice(0, 20000) }] };
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const err = new Error("gemini " + res.status);
    err.status = res.status;
    throw err;
  }
  const j = await res.json();
  const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
  const text = parts.map(p => p.text || "").join("").trim();
  if (!text) throw new Error("gemini empty");
  return text;
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.GEMINI_API_KEY) return new Response("AI is not configured.", { status: 503 });
  const ip = request.headers.get("CF-Connecting-IP") || "anon";
  if (rateLimited(ip)) return new Response("Slow down a little and try again.", { status: 429 });
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > MAX_BODY) return new Response("Message too long.", { status: 413 });

  let messages;
  try {
    const body = await request.json();
    messages = Array.isArray(body.messages) ? body.messages.slice(-24) : null;
  } catch (e) { /* fall through */ }
  if (!messages || !messages.length) return new Response("Bad request.", { status: 400 });

  const key = cacheKey(messages);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 10 * 60 * 1000) {
    return new Response(hit.text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  const { sys, contents } = toContents(messages);
  const primary = env.GEMINI_MODEL || "gemini-2.5-flash-lite";
  const fallback = env.GEMINI_FALLBACK_MODEL || "gemini-2.5-flash";
  try {
    let text;
    try {
      text = await callGemini(env, primary, sys, contents);
    } catch (e) {
      if (e.status && e.status < 500 && e.status !== 429) throw e;
      text = await callGemini(env, fallback, sys, contents);
    }
    cache.set(key, { text, at: Date.now() });
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
    return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  } catch (e) {
    const status = e.status === 429 ? 429 : 503;
    return new Response("The AI is busy right now. Try again in a moment.", { status });
  }
}
