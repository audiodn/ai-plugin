# AudioDN plugin (Claude Code)

Hosted audio library for agents: store, play, and preview audio, plus secure AudioDN upload and playback skills.

## Install

In Claude Code (2.1.275 or later):

```
/plugin install audiodn --marketplace audiodn/ai-plugin
```

Older versions: `/plugin marketplace add audiodn/ai-plugin`, then
`/plugin install audiodn@audiodn-ai-plugin`. The plugin installs disabled
because it connects a remote MCP server; enable it in `/plugin`.

## What you get

- The `audiodn` skill: when to use AudioDN, the secure upload and playback
  sequences, output presets, gated previews, transcription, web components,
  webhooks, and a project validator.
- The hosted AudioDN MCP server (https://mcp.audiodelivery.net/mcp): documentation tools
  with no account, and live tools (store, play, presets, keys, embeds, usage)
  after you sign in.

Slash commands:

- `/audiodn:store-agent-audio` — keep audio the agent generated or found, then play or preview it
- `/audiodn:add-audio-upload` — add a secure upload flow (component or custom)
- `/audiodn:add-audio-playback` — add playback, previews, or signed delivery
- `/audiodn:add-gated-previews` — preview for everyone, full track after login or purchase
- `/audiodn:transcribe-audio` — transcripts and timed captions
- `/audiodn:set-up-output-presets` — formats, quality levels, and previews for every track
- `/audiodn:build-audio-site` — a full upload-to-playback audio site
- `/audiodn:audit-audiodn-integration` — check an existing integration for key leaks and wrong flows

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
