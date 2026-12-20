---
name: set-up-output-presets
description: Choose the AudioDN output formats, quality levels, and previews every track gets
---

# Set up output presets

Use this when the user asks for formats, bitrates, "a low-quality version for
mobile," previews, or "make every track also have X."

## Start from what exists

1. `adn_list_output_presets` — never invent indexes or assume `hq`/`lq` exist.
2. Ask, or infer from the app, what the audio is for: podcasting, music,
   ecommerce, audiobooks, voice_messages, video, or general.

## Pick the smallest change

Follow `skills/audiodn/references/processing-and-outputs.md`.

- **A recommended pack:** `adn_apply_output_preset_category { category_id }`.
  Existing indexes are skipped.
- **One specific output:** `adn_create_output_preset` — `transcode` (`codec`
  `aac`/`mp3`/`ogg`/`opus`, `bitrate`, `is_stereo`) or `preview`
  (`preview_seconds`, or `preview_type: "percent"` with `preview_start_percent`).
- **Only one track:** `adn_create_track_output` instead of an org preset.
- **Change one track's output** ("make this track's preview 65 seconds",
  "start it at 1:10 and end at 2:15", "re-encode hq at 192k"):
  `adn_change_track_output` — only the named settings change, the track stays
  playable, and it waits for the result. Undo with `adn_remove_track_output`
  (back to the preset's version). To change it for every track, change the org
  preset instead.

New presets apply to new uploads. To also process the existing library, pass
`apply_to_existing: true` (optionally with `collection_id`) — **confirm with
the user first** on large libraries; it queues one job per track. Transcription
presets are never backfilled.

## Fix or regenerate

`adn_reprocess_track { track_id }` reruns outputs that failed or never ran;
pass `output_indexes` to rerun specific ones, with their current settings. On a
ready track the track stays ready; each output replaces its previous file only
if it succeeds, and results arrive on the Track File webhook (not Track
Processing). If the app's backend must react, suggest setting that webhook
(`adn_set_webhooks`, `webhook_url_file`).

## Wording

Describe this as format standardization or transcoding. Do not claim LUFS or
loudness normalization.

## After

Report the presets now active (index, type, settings), whether existing tracks
were queued, and which `outputs` / `output_indexes` the app's player and play
sessions should use. Update app code that hard-codes output indexes.
