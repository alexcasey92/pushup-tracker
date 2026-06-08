// The Climb · sync edge function
// Custom auth: a private sync code is the only secret (verify_jwt is disabled on
// purpose). The code is checked inside the SECURITY DEFINER RPCs. This function
// uses the anon key to call those RPCs; the table itself is unreachable directly.
//
// Deployed to Supabase project oyawlbgqatejasikumes via the Supabase MCP.
// Client contract: POST { op: "pull" | "push", code, state? } to
//   https://oyawlbgqatejasikumes.supabase.co/functions/v1/sync

import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MIN_CODE = 8;
const MAX_BYTES = 200_000;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "content-type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const raw = await req.text();
  if (raw.length > MAX_BYTES) return json({ error: "payload too large" }, 413);

  let body: any;
  try { body = JSON.parse(raw); } catch { return json({ error: "invalid JSON" }, 400); }

  const op = body?.op;
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (code.length < MIN_CODE) return json({ error: `code must be at least ${MIN_CODE} characters` }, 400);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { auth: { persistSession: false } },
  );

  if (op === "pull") {
    const { data, error } = await supabase.rpc("sync_pull", { p_code: code });
    if (error) return json({ error: error.message }, 500);
    const row = Array.isArray(data) ? data[0] : data;
    return json({ state: row?.state ?? null, updated_at: row?.updated_at ?? null });
  }

  if (op === "push") {
    const state = body?.state;
    if (!state || typeof state !== "object" || Array.isArray(state)) {
      return json({ error: "state object required" }, 400);
    }
    const { data, error } = await supabase.rpc("sync_push", { p_code: code, p_state: state });
    if (error) return json({ error: error.message }, 400);
    return json({ ok: true, updated_at: data ?? null });
  }

  return json({ error: "unknown op (use pull or push)" }, 400);
});
