# Supabase backend (cloud sync)

This folder is the source of truth, for reference and version control, for the optional cloud-sync backend. It was applied to the Supabase project `oyawlbgqatejasikumes` (org "My Org") using the Supabase MCP, not the Supabase CLI. If you adopt the CLI later, these files are ready to use.

## What is here

- `schema.sql` : the table and the two code-gated functions, consolidated and re-appliable.
- `functions/sync/index.ts` : the deployed `sync` edge function.

## How it works

Cloud sync is optional, local-first, and additive. The app works fully offline and with sync off, using localStorage as the local source of truth (see `../storage.js`). When a private code is set, the client pulls and merges on load and on tab focus, and pushes (debounced) on change.

- One row per code lives in `public.tracker_state(sync_code, state jsonb, updated_at)`.
- The table is locked (RLS on, no policies). Access is only through `sync_pull(code)` and `sync_push(code, state)`, which are `SECURITY DEFINER` and gate by the secret code.
- The `sync` edge function is the single public entry point (deployed with `verify_jwt` off, since the code is the auth). It calls the RPCs with the anon key and adds CORS.

Client contract:

```
POST https://oyawlbgqatejasikumes.supabase.co/functions/v1/sync
{ "op": "pull" | "push", "code": "<your secret code>", "state": { ... } }
```

## Security model

Access is gated entirely by the secret sync code, which is high entropy when generated in-app. Inputs are validated and `sync_push` caps payload size. The Supabase advisor warns that the `SECURITY DEFINER` functions are anon-executable; that is intentional for this "private code" model. Keep the code secret: anyone with it can read or write that code's data. Revisit (real auth, RLS by user) if the data ever becomes sensitive.
