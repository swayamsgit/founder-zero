// GET /api/health - reports which backend capabilities are live.
export async function onRequestGet(context) {
  const { env } = context;
  return Response.json({
    ok: true,
    ai: !!env.GEMINI_API_KEY,
    sync: !!env.FZ_KV
  });
}
