# MCP readiness audit (OpenAI / marketplace)

**Audited:** 2026-12-20  
**Hosted URL:** `https://mcp.audiodelivery.net/mcp`  
**Registry:** `net.audiodelivery/mcp`  
**npm:** `@audiodn/mcp` (local source audited at 0.10.0, 75 tools)  
**Script:** `node scripts/audit-mcp.mjs` (reads `mcp/src/tools/types.ts` and every `mcp/src/tools/*.ts` tool file)

## Transport / auth

| Mode | Auth |
|------|------|
| Hosted Streamable HTTP | OAuth 2.1 (authorization code + PKCE) against AudioDN account. Knowledge tools and the embed builders (`adn_build_player_embed`, `adn_build_uploader_embed`, `adn_build_recorder_embed`) work without an account; live tools return 401 so the client starts OAuth. Pasted API Access keys are rejected. Full live tools including deletes when authenticated (`dry_run` supported). |
| Local stdio `npx -y @audiodn/mcp` | Knowledge tools without key; `ADN_API_KEY` enables live tools including deletes. |

## Annotation status

In `mcp/src/tools/types.ts` (0.3.4+, audited at 0.10.0):

- `READ_ONLY`, `WRITE`, `WRITE_IDEMPOTENT`, and `LOCAL_READ_ONLY` all set
  `destructiveHint: false`.
- `DESTRUCTIVE` sets `destructiveHint: true` (the three resource deletes,
  `adn_delete_output_preset`, and `adn_revoke_api_key`).
- 0.10.0 inventory: 11 local read-only (knowledge + embed builders), 33 API
  read-only, 19 write, 6 idempotent write, 5 destructive. Every tool spreads a
  preset; none is unannotated.

**OpenAI annotation blocker from 2026-07-19 is resolved in source.** Re-run
`node scripts/audit-mcp.mjs` after MCP changes; `openaiBlockers` should be empty
when `writePresetHasDestructiveFalse` is true.

Hosted Worker deployment may lag the npm/source version — verify
`https://mcp.audiodelivery.net/` reports the expected package version before
marketplace submission.

## Marketing language note

`mcp/server.json` must **not** claim LUFS or loudness targeting. Current wording is
upload / transcode / stream / deliver outputs (no LUFS).
