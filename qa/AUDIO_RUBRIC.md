# Audio Quality Rubric

Codifies `TECHNIQUE.md`'s manual audio guidance (§4-6) as numeric, machine-checkable thresholds,
and adds one check upstream does not have: a spectral-masking check between voice and music.
Checks run via `qa/scripts/audio_metrics.py` against the pre-mux stems (voice track + music
track, before `mix.py`/equivalent sums them) and against the final mix/mux output. Record
results as PASS/FAIL with the measured number in `qa/report.md`.

## 1. Loudness (existing, kept as a hard gate)
- [ ] 1.1 — Integrated loudness is −14 LUFS ± 1 LU on the final file (`ffmpeg -af ebur128`,
      already run by `core/render/mux.sh`'s two-pass loudnorm).
- [ ] 1.2 — True peak ≤ −1 dBTP.
- [ ] 1.3 — No `blackdetect`/silent-but-should-have-audio segments outside the intentional
      silences DIRECTOR §6 asks for (at least 2 before the turn) — those are expected and exempt.

## 2. Voice/music balance (existing guidance, now numeric)
- [ ] 2.1 — Voice RMS is 8-12 dB above music RMS during spoken lines (TECHNIQUE §4 says "about
      10 dB"; some styles' own `mix.py` target 8 dB — both are within range).
- [ ] 2.2 — Low end (20–120 Hz band energy) sits within −4 to −2 dB relative to full-mix RMS
      (TECHNIQUE §5: "keep 20–120 Hz around −3 dB relative to the rest").

## 3. NEW — spectral masking check (not in upstream)
RMS ducking alone can still leave music energy in the same band as the voice's formants, making
dialogue hard to parse even when levels look fine on a meter. This check looks at band overlap
during active dialogue, not just overall level.
- [ ] 3.1 — During every segment with active dialogue (from the voice stem's own envelope, same
      `duck` signal the mix script already computes), music's spectral energy in the 1–4 kHz
      band (vocal presence/intelligibility range) is ≤ −6 dB relative to the voice's energy in
      the same band, measured via short-window FFT (100ms frames) over the segment — not a
      single RMS number for the whole clip.
- [ ] 3.2 — No more than 10% of a dialogue segment's frames exceed the −6 dB masking threshold
      (a brief transient is tolerable; sustained masking is not).
- [ ] 3.3 — If 3.1/3.2 fail, the fix is a targeted EQ dip in the offending band during that
      segment (not just a lower fader) — record which segment and the dip applied in
      `qa/report.md`.

## 4. Sync (existing, kept as a hard gate)
- [ ] 4.1 — Where the style ships its own `cuecheck.py` (`styles/<slug>/demo/tools/`), every
      sound-design/cue-map hit matches its visual event; target 0ms, hard-fail above ±1 frame
      (1/24s ≈ 42ms). Where a style has none, port the pattern from `styles/microgame/` or
      `styles/art-deco/` (TECHNIQUE §3) into the project rather than skipping the check.
- [ ] 4.2 — `core/tts/asr_check.py` exits 0 for every narration line (speech-to-text round trip
      confirms the line is intelligible as delivered).

## Scoring
Same bounded budget as the visual rubric: one fix round on any FAIL, one re-check of just the
failed items, then log and accept if still failing rather than looping indefinitely.
