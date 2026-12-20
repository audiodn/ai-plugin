# Changelog

## 1.5.0

- Add or change outputs on one track after upload: the skill and the
  `set-up-output-presets` workflow cover `adn_change_track_output` ("make the
  preview 65 seconds", exact `preview_start_seconds` / `preview_end_seconds`
  windows), `adn_remove_track_output`, `replace`, and `wait`.
- Webhooks reference: `track_file.updated`, `previous_kept`, `output`, and why
  outputs added to a ready track report only on the Track File webhook.

## 1.4.0

- Three new workflows (slash commands on Claude Code and Cursor, skill sections
  on Codex): `add-gated-previews` (preview for everyone, full after purchase),
  `transcribe-audio` (transcripts and captions, AI Credits checks), and
  `set-up-output-presets` (formats, quality, previews, backfill, reprocess).
- Claude Code manifest declares `privacyPolicyUrl` and drops the unrecognized
  `logo` field; `claude plugin validate --strict` passes clean.
- Each platform bundle README now has install steps, the workflow list, how
  OAuth sign-in works, and privacy/terms links. Removed the stale line saying
  hosted live tools need a Bearer API key.
- Platform-neutral wording: the skill and listings no longer describe
  AudioDN as being for a "Cursor bot".

## 1.3.0

- Skill aligned with MCP 0.10.0 and OpenAPI 1.6.3. New references:
  `mcp.md` (OAuth/trial setup, intent → tool map, other languages, reporting,
  billing return URLs), `gated-playback.md` (preview for everyone, full after
  purchase; `adn_setup_gated_playback` and REST), `transcription.md`.
- `processing-and-variants.md` is now `processing-and-outputs.md`: org presets
  with `apply_to_existing`, real `apply_category` ids, track `transcribe`
  outputs.
- Client keys use `output_indexes` and `is_downloadable`; play sessions use
  `output_indexes`; player uses `outputs="hq,lq"`. Client keys can only create
  play/upload sessions. Web components reference covers the embed builders,
  `locale`, events, and the key `--adn-*` theming variables.
- `GET /v1/track` (org-wide list/search) in the catalog reference;
  `known-endpoints.json` stamped 1.6.0.
- Evaluations cover hosted OAuth, gated playback, transcription, usage
  reports, theming, and a non-English prompt.
- `validate:mcp` audits every `mcp/src/tools/*.ts` file (75 tools at 0.10.0);
  `validate:openapi` checks the canonical output-preset, usage, webhook, and
  billing paths. Stamps record relative source paths only.
- Installing in Cursor no longer asks for `ADN_API_KEY`: the hosted MCP
  signs in with OAuth and never read that variable. Local stdio users set the
  key in their own environment. The validator now rejects the variable.
- Sync and audit stamps are rewritten only when their content changes, not on
  every run. `known-endpoints.json` is stamped OpenAPI 1.6.3.
- Reprocess (`adn_reprocess_track`) and category backfill
  (`apply_to_existing`) in the processing reference and the MCP intent map.

## 1.2.0

- Hosted MCP guidance is OAuth-first. Pasted API Access keys are rejected on
  the hosted endpoint; `ADN_API_KEY` is the local stdio path.
- Store-audio workflow covers the default Library, `PUT_AUDIO_BYTES`,
  `idempotency_key`, and `adn_wait_for_processing`.
- Webhook reference includes the organization webhook API and MCP tools.
- Account links use `https://account.audiodelivery.net`.
- `known-endpoints.json` matches OpenAPI 1.5.0. The validator no longer warns
  on the canonical docs host.

## 1.1.1

- Player attribute preferred name is `outputs` (`output-indexes` and `variants`
  remain compatible aliases; layout `variant` unchanged).

## 1.1.0

- Default skill language uses **output presets / outputs**; legacy “variant”
  names mentioned briefly where wire fields or paths still use them.
- Player docs prefer `output-indexes` (`variants` still works); layout `variant`
  unchanged.
- `known-endpoints.json` adds canonical `/v1/output_preset` and
  `/v1/track/{track_id}/output` (legacy paths retained).
- Updated processing, playback, upload, webhooks, product overview, and related
  references.

## 1.0.2 — 2026-08-21

- Cursor plugin **Configure** field for optional `ADN_API_KEY` so hosted MCP live tools (list, store, play) can run
- Hosted MCP configs use the bare URL for OAuth account login (no pasted Authorization header)
- Copy and skill describe AudioDN as a hosted library to store, play, and preview agent audio
- New `/store-agent-audio` workflow; install steps in README

## 1.0.1 — 2026-08-21

- Show **AudioDN** as the plugin title (Cursor `displayName`) instead of lowercase `audiodn`
- Use the Audio Delivery Network mark (official bar logo SVG + existing square/wide PNGs)
- Align listing author, brand color, and marketplace metadata with product branding

## 1.0.0 — 2026-07-19

- Initial independent repository with canonical `src/` and generated `dist/{cursor,claude,openai}`
- AudioDN skill, four workflows, opt-in Cursor rule, hosted MCP wiring
- Validation scripts (manifests, OpenAPI, MCP audit, links) and GitHub Actions CI
- Submission drafts for Cursor, Claude community, and OpenAI (with MCP readiness blockers documented)
