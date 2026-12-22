#!/bin/sh
# One command: "Signal Cut" — Viral Explainer demo (vertical 1080x1920).
#   sh demo/build.sh [from-step] [to-step]
#   steps: prep lines voice asr score events check mix subs video mux gate
#   e.g. sh demo/build.sh          everything
#        sh demo/build.sh mix      from the mix to the end (voice and score are kept)
# Each step logs to logs/<step>.log and prints one line; on failure it prints the last 20 lines and stops.
# Fonts (OFL) and the Kokoro model are fetched/kept by prep and the voice step; a fresh clone builds.
set -e
P="$(cd "$(dirname "$0")" && pwd)"; FILM="$(cd "$P/.." && pwd)"; NAME="viral-explainer"; SIZE="1080x1920"
LIB="${LIB:-$(cd "$P/../../.." && pwd)}"; export LIB
[ -f "$LIB/core/README.md" ] || { echo "library not found at $LIB: set LIB=<library root>" >&2; exit 2; }
cd "$LIB"
if [ -x .venv/bin/python ]; then PY=.venv/bin/python; elif [ -x .venv/Scripts/python.exe ]; then PY=.venv/Scripts/python.exe; else echo "no .venv: run sh plugin/skills/lemo-opuscar/scripts/setup.sh deps" >&2; exit 2; fi
mkdir -p "$P/logs" "$P/out"
FROM="${1:-prep}"; TO="${2:-gate}"; on=0; FPS=24

run() {
  s=$1; shift
  [ "$s" = "$FROM" ] && on=1
  if [ $on = 1 ]; then
    printf '%-7s ' "$s"
    if "$@" > "$P/logs/$s.log" 2>&1; then tail -n 1 "$P/logs/$s.log" | cut -c1-150; [ -s "$P/logs/$s.log" ] || echo ok
    else echo "FAILED (logs/$s.log):"; tail -n 20 "$P/logs/$s.log"; exit 1; fi
  fi
  [ "$s" = "$TO" ] && exit 0
  return 0
}
prep() { sh "$P/tools/fonts.sh"; }
voice() { $PY core/tts/tts.py "$P/lines.json" "$P/voices"; }
asr()   { $PY core/tts/asr_check.py "$P/lines.json" "$P/voices" --lang en; }
subs()  { $PY "$P/tools/kit.py" cues && $PY core/render/srt.py "$P/cues.json" "$FILM/$NAME.srt"; }
gate()  { node qa/scripts/gate.mjs "$P" --size "$SIZE" --final "../$NAME.mp4"; c=$?; echo "gate exit $c (0 pass, 1 fail, 2 visual rubric TODO)"; [ $c -ne 1 ]; }
stills() {   # poster (signature shot) + gallery style frame, from the finished film
  ffmpeg -v error -y -ss 13.2 -i "$FILM/$NAME.mp4" -frames:v 1 -q:v 2 "$FILM/poster.jpg"
  mkdir -p "$P/stills"; ffmpeg -v error -y -ss 13.2 -i "$FILM/$NAME.mp4" -frames:v 1 -q:v 2 "$P/stills/styleframe.jpg"
  echo "poster.jpg + stills/styleframe.jpg"
}

run prep   prep
run lines  $PY "$P/tools/kit.py" lines
run voice  voice
run asr    asr
run score  $PY "$P/music/score.py"
run events node core/render/events.mjs "$P" --size "$SIZE"
run check  $PY "$P/tools/kit.py" check
run mix    $PY "$P/mix.py"
run subs   subs
run video  node core/render/video.mjs "$P" --fps "$FPS" --workers "${WORKERS:-3}" --size "$SIZE" --out "$P/out/video.mp4"
run mux    sh core/render/mux.sh "$P/out/video.mp4" "$P/mix.wav" "$FILM/$NAME.mp4" "$FPS" "${GRAIN:-2}"
run stills stills
run gate   gate
echo "film: $FILM/$NAME.mp4"
