# AudioDN plugin (OpenAI Codex)

Hosted audio library for coding agents: store, play, and preview audio, plus AudioDN MCP and integration skills.

## Install

Add the marketplace (Codex CLI 0.125.0 or later), then run `codex`,
open `/plugins`, and install **AudioDN**:

```bash
codex plugin marketplace add audiodn/ai-plugin
```

## What you get

- The `audiodn` skill: when to use AudioDN, the secure upload and playback
  sequences, output presets, gated previews, transcription, web components,
  webhooks, and a project validator.
- The hosted AudioDN MCP server (https://mcp.audiodelivery.net/mcp): documentation tools
  with no account, and live tools (store, play, presets, keys, embeds, usage)
  after you sign in.

The `audiodn` skill covers these workflows (ask for them in plain language):

- keep audio the agent generated or found, then play or preview it
- add a secure upload flow (component or custom)
- add playback, previews, or signed delivery
- preview for everyone, full track after login or purchase
- transcripts and timed captions
- formats, quality levels, and previews for every track
- a full upload-to-playback audio site
- check an existing integration for key leaks and wrong flows

## Sign in

The first live tool opens account.audiodelivery.net. Sign in (or start a trial),
pick an organization, and Allow. That creates a revocable API key labeled
`MCP · …` under Settings → API Keys; delete it to disconnect. Do not paste an
API key into the hosted server — it is rejected. Local stdio
(`npx -y @audiodn/mcp` with `ADN_API_KEY`) is the alternative.

## Security

- Server API Access keys must not appear in browser or mobile code.
- Client-side Player/Uploader keys only in documented scopes.
- Secrets from environment variables or the platform credential mechanism.

## Links

- Docs: https://audiodelivery.net/docs/
- OpenAPI: https://audiodelivery.net/openapi.json
- AI guide: https://audiodelivery.net/for-ai-agents/
- Privacy: https://audiodelivery.net/privacy
- Terms: https://audiodelivery.net/terms

## License

MIT — see LICENSE.
