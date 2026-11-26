@AGENTS.md

## Token budget (Claude Code only)

Everything that enters the conversation is re-sent on every later turn, so keep tool output, images and file reads small.

- **Long-running tools go to a log file; read only the end.** `video.mjs`, `still.mjs`, `tts.py`, `tts_zh.py`, `asr_check.py`, `mux.sh`, `gate.mjs`, `build.sh`, `setup.sh` and any ffmpeg call: redirect stdout and stderr to `<project>/logs/<step>.log`, then show the last 15–20 lines. Read more of the log only when those lines show an error.
- **Look at contact sheets, not single stills.** Review frames through one `core/render/sheet.py` sheet with `--w 320` (up to about 12 frames per sheet). Open a single full-size still only to check one detail the sheet can't show. Never view the same frame twice in a session.
- **Read guides by section.** For `DIRECTOR.md`, `TECHNIQUE.md`, `MY-STYLES.md`, `MANUAL.md` and `core/README.md`, find the section with Grep (heading or §number) and read only that range with offset/limit. Read a whole guide only when the task needs all of it.
- **Stay inside the folders you need.** `styles/` (~6 GB) and `films/` (~1 GB) are large: search only the one style or project you are working on, never all of `styles/` or `films/`. Never read audio, video, model or font files.
- **Edit, don't rewrite.** Change existing scene code with small edits; rewrite a whole file only when most of it changes.
- **Test short.** While working on the look or a fix, render short ranges (`still.mjs --range`, or a few seconds of video); render the full film only when the parts are right.
- **Quiet installs and downloads.** Use quiet flags (`npm --silent`, `pip -q`, `curl -sS`) or send the output to a log as above.
