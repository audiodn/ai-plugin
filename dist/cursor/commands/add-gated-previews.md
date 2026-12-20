---
name: add-gated-previews
description: Play a short AudioDN preview for everyone and the full track only after login or purchase
---

# Add gated previews (preview for everyone, full after purchase)

Use this for paid episodes, beat stores, courses, sample packs, and
members-only audio — "anyone can hear 30 seconds, buyers get the whole thing."

AudioDN does not know who bought what; the app checks that. AudioDN enforces
which outputs each key or session can play, so the public page cannot reach the
full file even if someone copies its key.

## Before editing

1. Inspect the app: where the public listing page renders, where the
   logged-in / purchased page renders, and how the server checks a purchase or
   membership today. Reuse that check — do not build a parallel auth system.
2. Find the `track_id` or `collection_id` being sold (ask if unclear).
3. List presets first (`adn_list_output_presets`). Do not invent indexes.

## Set it up

Follow `skills/audiodn/references/gated-playback.md`.

1. **MCP (fastest):** `adn_setup_gated_playback` with `track_id` or
   `collection_id` and `server_language` (`node`, `python`, or `php`). It checks
   the presets, mints a preview-only Client-Side Player key, and returns the
   public HTML, the server route, and the paid-page HTML. If the preview preset
   is missing it returns the `adn_create_output_preset` call to make first —
   confirm with the user before `apply_to_existing` on a large library.
2. **Public page:** `<audiodn-player>` with the preview-only key
   (`output_indexes: ["preview"]`) and `outputs="preview"`.
3. **Paid page:** after the app's own login/purchase check, the server (API
   Access key from env, never the browser) mints
   `POST /v1/play_session/track` with the full output indexes (for example
   `["hq"]`) and a short `expires_in`, then renders the player with
   `play-session-id`. Mint a new session per page view. Add
   `"is_downloadable": true` only if buyers may download.

## Rules

- Never ship an API Access key, or a Player key without `output_indexes`, to a
  public page — it can play every output.
- Never set both `api-key` and `play-session-id` on one player.
- Do not persist play session IDs or signed URLs; persist `track_id` /
  `collection_id` and the output indexes.

## After editing

- Load the public page signed out and confirm only the preview plays.
- Confirm the full version plays only after the purchase check passes.
- Optional: compare preview vs full listening with `adn_get_delivery`.
- Run the AudioDN validator script.
