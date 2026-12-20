# AudioDN plugin

Skills, workflows, and MCP that help coding agents **store, play, and preview
audio** with **AudioDN** (Audio Delivery Network) — and add the same APIs to an
app — for Cursor, Claude Code, and OpenAI/Codex.

This repository is the public **AudioDN plugin**, not a separate AudioDN product.

## What it does

AudioDN is a hosted library for audio that agents generate or find, and for
apps that need upload, transcoding, previews, and playback without a custom
S3/FFmpeg pipeline.

- Teaches the secure store sequence (session → **per-track** create → PUT → readiness → play/preview)
- Packages an `audiodn` skill with on-demand references
- Workflows: store agent audio, add upload, add playback, build an audio site, audit an integration
- Wires the hosted AudioDN MCP server (knowledge tools with no account; live catalog/store/play after OAuth; pasted API keys are rejected)
- Ships deterministic platform bundles under `dist/` for marketplace review

## How it differs from related packages

| Package | Role |
|---------|------|
| **This plugin** ([`@audiodn/ai-plugin`](https://www.npmjs.com/package/@audiodn/ai-plugin)) | Marketplace skills + workflows + MCP config for AI coding tools |
| [`@audiodn/mcp`](https://www.npmjs.com/package/@audiodn/mcp) | MCP server (hosted HTTP or local stdio) exposing docs + optional live API tools |
| [`@audiodn/agent-kit`](https://www.npmjs.com/package/@audiodn/agent-kit) | CLI that installs guidance files into an application repo |

## Supported platforms

| Platform | Bundle | Marketplace pointer |
|----------|--------|---------------------|
| Cursor | `dist/cursor` | `.cursor-plugin/marketplace.json` |
| Claude Code | `dist/claude` | `.claude-plugin/marketplace.json` |
| OpenAI / Codex | `dist/openai` | `.agents/plugins/marketplace.json` |

**Marketplace status:** Not claimed approved. See `submission/` for checklists and blockers.

## Upload and playback (high level)

1. Create an upload session (`POST /v1/upload_session`).
2. Create each track (`POST /v1/upload/{upload_session_id}/track`).
3. Upload bytes to `track_upload.upload_url`.
4. Wait until the track is ready (poll or webhook).
5. Create a play session or use signed delivery / web components.

Creating an upload session does not itself return the final upload URL for each track. Each track requires its own track-creation request.

## Security boundaries

- Server API Access keys never in browser/mobile code
- Client Player/Uploader keys only in documented scopes
- Secrets from env / platform credential stores
- Do not log Authorization headers or API keys
- Verify unfamiliar calls against [OpenAPI](https://audiodelivery.net/openapi.json)

## Install

| Platform | Install |
|----------|---------|
| Claude Code | `/plugin install audiodn --marketplace audiodn/ai-plugin` (2.1.275+), or `/plugin marketplace add audiodn/ai-plugin` then `/plugin install audiodn@audiodn-ai-plugin`. Installs disabled (it connects a remote MCP server); enable it in `/plugin`. |
| OpenAI Codex | `codex plugin marketplace add audiodn/ai-plugin`, then `/plugins` in `codex` and install AudioDN (CLI 0.125.0+). |
| Cursor | Cursor Marketplace once listed, or clone and `ln -sfn "$(pwd)/dist/cursor" ~/.cursor/plugins/local/audiodn`, then **Developer: Reload Window**. |

The plugin connects the hosted MCP URL with no API key. The first live tool
opens [account.audiodelivery.net](https://account.audiodelivery.net) for OAuth
(sign in or start a trial, pick an organization, Allow). `ADN_API_KEY` is only
for local stdio (`npx -y @audiodn/mcp`); the hosted endpoint rejects a pasted
key. Never put an API Access key in browser or component code.

## Workflows

Slash commands on Claude Code and Cursor (`/audiodn:<name>`); on Codex, ask in
plain language and the skill follows the same steps.

| Workflow | What it does |
|----------|--------------|
| `store-agent-audio` | Keep audio the agent generated or found, then play or preview it |
| `add-audio-upload` | Secure upload flow (component or custom) |
| `add-audio-playback` | Playback, previews, or signed delivery |
| `add-gated-previews` | Preview for everyone, full track after login or purchase |
| `transcribe-audio` | Transcripts and timed captions (AI Credits) |
| `set-up-output-presets` | Formats, quality levels, and previews for every track |
| `build-audio-site` | A full upload-to-playback audio site |
| `audit-audiodn-integration` | Find key leaks, missing per-track uploads, wrong hosts |

## MCP

- **Default (hosted):** `https://mcp.audiodelivery.net/mcp`  
  Knowledge tools work without an account. Live API tools use OAuth. Pasted API Access keys are rejected.
- **Registry:** `net.audiodelivery/mcp`
- **Local:** `npx -y @audiodn/mcp` with `ADN_API_KEY`

## Local testing

```bash
npm ci
npm run build
npm run validate
npm test
```

### Cursor

The local symlink in **Install** is enough. Reload the window after rebuilds so
`displayName` and the logo pick up.

### Claude Code

```bash
claude plugin validate ./dist/claude --strict   # manifest + plugin directory checks
claude plugin validate .                         # marketplace.json
claude --plugin-dir ./dist/claude
```

### OpenAI / Codex

`codex plugin marketplace add .` reads `.agents/plugins/marketplace.json` (points at `./dist/openai`); then install from `/plugins`.

## Development

Canonical content lives in `src/`. Run `npm run build` to regenerate `dist/` (committed; no symlinks).

```bash
npm run sync -- --local    # reviewable sync against sibling monorepo when present
npm run validate:openapi
npm run validate:mcp
npm run check:links
```

## Versioning

Semver in `package.json`. Bump the version when shipping marketplace updates, rebuild and commit `dist/`, then publish:

```bash
npm run ci          # build + validate + audits + tests
npm publish         # scoped public; runs prepublishOnly (build + validate + test)
```

The published tarball contains only the platform bundles (`dist/`), `README.md`, `LICENSE`, and `CHANGELOG.md` — source, scripts, tests, and `submission/` are excluded via the `files` allowlist.

## License

MIT
