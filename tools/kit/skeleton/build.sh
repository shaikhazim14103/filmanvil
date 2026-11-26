#!/bin/sh
# Build this film in one command:   sh build.sh [from-step] [to-step]
#   steps: prep lines voice asr score events check mix subs video mux gate   (prep = tools/fonts.sh + tools/prep.sh)
#   e.g.   sh build.sh              everything
#          sh build.sh mix          from the mix to the end (voice and score are kept)
#          sh build.sh voice mix    only voice → mix
# Each step writes logs/<step>.log and prints one line; on failure it prints the last 20 lines of that log and stops.
# Env: LIB (library root), WORKERS (render workers, default 3), GRAIN (film grain for mux, default __GRAIN__).
set -e
P="$(cd "$(dirname "$0")" && pwd)"; NAME="$(basename "$P")"
LIB="${LIB:-__LIB__}"; export LIB
[ -f "$LIB/core/README.md" ] || { echo "library not found at $LIB: set LIB=<library root>" >&2; exit 2; }
cd "$LIB"
if [ -x .venv/bin/python ]; then PY=.venv/bin/python; elif [ -x .venv/Scripts/python.exe ]; then PY=.venv/Scripts/python.exe; else echo "no .venv: run sh plugin/skills/lemo-opuscar/scripts/setup.sh deps" >&2; exit 2; fi
mkdir -p "$P/logs" "$P/out"
FROM="${1:-prep}"; TO="${2:-gate}"; on=0; FPS=$($PY "$P/tools/kit.py" get fps); FPS="${FPS:-24}"

run() {   # run <step> <command…>: skipped outside FROM..TO
  s=$1; shift
  [ "$s" = "$FROM" ] && on=1
  if [ $on = 1 ]; then
    printf '%-7s ' "$s"
    if "$@" > "$P/logs/$s.log" 2>&1; then tail -n 1 "$P/logs/$s.log" | cut -c1-150; [ -s "$P/logs/$s.log" ] || echo ok
    else echo "FAILED (logs/$s.log):"; tail -n 20 "$P/logs/$s.log"; exit 1; fi
  fi
  if [ "$s" = "$TO" ]; then exit 0; fi
  return 0
}
has_vo() { [ "$($PY "$P/tools/kit.py" get vo)" != "[]" ] && [ -n "$($PY "$P/tools/kit.py" get vo)" ]; }
voice() {
  has_vo || { echo "no voice lines"; return 0; }
  if [ "$($PY "$P/tools/kit.py" get voice.engine)" = edge ]; then $PY core/tts/tts_zh.py "$P/lines.json" "$P/voices"
  else $PY core/tts/tts.py "$P/lines.json" "$P/voices"; fi
}
asr() { has_vo || { echo "no voice lines"; return 0; }; L=$($PY "$P/tools/kit.py" get voice.asr); $PY core/tts/asr_check.py "$P/lines.json" "$P/voices" --lang "${L:-auto}"; }
prep() {   # fetch fonts, then any one-time asset step the kit adds (tools/prep.sh gets P and PY)
  if [ -f "$P/tools/fonts.sh" ]; then sh "$P/tools/fonts.sh" || return 1; else echo "no tools/fonts.sh (system fonts only)"; fi
  if [ -f "$P/tools/prep.sh" ]; then P="$P" PY="$LIB/$PY" sh "$P/tools/prep.sh"; fi
}
subs() { $PY "$P/tools/kit.py" cues && $PY core/render/srt.py "$P/cues.json" "$P/$NAME.srt"; }
gate() { node qa/scripts/gate.mjs "$P" --final "$NAME.mp4"; c=$?; echo "gate exit $c (0 pass, 1 fail, 2 visual rubric still TODO): see qa/report.md"; [ $c -ne 1 ]; }

run prep   prep
run lines  $PY "$P/tools/kit.py" lines
run voice  voice
run asr    asr
run score  $PY "$P/music/score.py"
run events node core/render/events.mjs "$P"
run check  $PY "$P/tools/kit.py" check
run mix    $PY "$P/mix.py"
run subs   subs
run video  node core/render/video.mjs "$P" --fps "$FPS" --workers "${WORKERS:-3}" --out "$P/out/video.mp4"
run mux    sh core/render/mux.sh "$P/out/video.mp4" "$P/mix.wav" "$P/$NAME.mp4" "$FPS" "${GRAIN:-__GRAIN__}"
run gate   gate
echo "film: $P/$NAME.mp4"
