# Release notes — 1.3.0

AudioDN AI plugin for Cursor, Claude Code, and OpenAI/Codex.

**Connection.** The plugin connects to the hosted MCP at
`https://mcp.audiodelivery.net/mcp`. Docs tools and the player, uploader, and
recorder embed builders work without an account; the first live tool starts an
OAuth sign-in (account, organization setup, optional trial). Installing the
plugin never asks for an API key. Developers who prefer a key can run the local
server (`npx -y @audiodn/mcp`) with `ADN_API_KEY` set in their own environment.

**What the skill covers**

- Uploads (upload session → per-track create → PUT bytes → wait for processing)
  and storing audio that agents generate or find.
- Output presets: create them by asking, apply them to existing tracks, and
  preset categories such as `ecommerce`, `podcasting`, and `audiobooks`.
- Playback: scoped client keys, server-minted play sessions, and the
  preview-for-everyone / full-version-after-purchase pattern
  (`adn_setup_gated_playback`).
- Web components: player, uploader, recorder, and waveform embeds, `locale`,
  `--adn-*` theming, and player events (`adn-ended` with `isPreview`).
- Transcription per track (`adn_transcribe_track`) and WebVTT captions.
- Reporting: play sessions vs per-output delivery vs organization usage and
  cost, and AI Credit spend.
- Requests in English, French, Spanish, and German.

**Checks in CI.** Every endpoint the skill names exists in OpenAPI 1.6.1; all
74 MCP tools are inventoried with annotations; built bundles match `src/`.

Marketplace listings are **not** claimed approved in this release. Full history:
[CHANGELOG.md](../CHANGELOG.md).
