---
name: transcribe-audio
description: Transcribe AudioDN tracks into text and timed captions, and show them in the app
---

# Transcribe audio and add captions

Use this for transcripts, captions/subtitles, searchable episode pages, show
notes, and accessibility.

Transcription spends **AI Credits**. Check the balance first
(`adn_get_ai_credits`; rates with `adn_get_ai_credit_rates`). A 402 means the
balance is too low — `adn_create_ai_credits_topup` returns a payment link for
the user. Tell the user before transcribing many tracks.

## One track (or a few)

Follow `skills/audiodn/references/transcription.md`.

1. `adn_transcribe_track { track_id, language?, diarize? }`. `language` is the
   **audio's** language (BCP-47 such as `en`, `fr-CA`, `pt-BR`), not the
   language the user writes in; omit it to detect. `diarize: true` labels
   speakers.
2. `adn_wait_for_processing { target: "track_output", track_id, output_index: "transcript" }`.
3. `adn_get_transcript { track_id }` for the plain text and language.

## Every new upload

`adn_apply_output_preset_category` with `podcasting` or `audiobooks` adds a
transcription preset alongside the recommended outputs. It is never backfilled
to existing tracks (that would spend credits on the whole library) — transcribe
older tracks one at a time on request. If no transcript preset appears, the
organization must enable transcription in the dashboard under Output presets.

## Show it in the app

- **Captions:** include the transcript index (default `transcript`) in the play
  session's `output_indexes` to get a signed `.vtt` URL, and add it as
  `<track kind="captions">` in a custom player. Do not persist the signed URL.
- **Text:** read `track.transcription` server-side (`GET /v1/track/{track_id}`)
  and render it on the page for search and accessibility.

## After

Report which tracks were transcribed, their detected language, and AI Credits
spent (`adn_get_ai_spend`). Run the AudioDN validator script if code changed.
