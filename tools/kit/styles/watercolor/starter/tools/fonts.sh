#!/bin/sh
# Fonts for this film (SIL Open Font License 1.1), from google/fonts pinned to one commit, into fonts/.
# Files already there are kept; FORCE=1 fetches them again. build.sh runs it in the prep step.
set -e
D=$(cd "$(dirname "$0")/.." && pwd)/fonts; mkdir -p "$D"
GF=https://raw.githubusercontent.com/google/fonts/86aced91de05cd4f96a06838124cca45be337b2b
get() {
  [ -s "$D/$1" ] && [ -z "$FORCE" ] && return 0
  # into a plain name first: Git Bash on Windows hands curl a path with [ ] in it unconverted
  curl -fsSL -g --retry 2 -o "$D/download.part" "$2" ||
    { rm -f "$D/download.part"; echo "could not fetch fonts/$1 from $2 (offline, or behind a proxy? curl uses https_proxy)" >&2; exit 1; }
  mv "$D/download.part" "$D/$1"; echo "fonts/$1"
}
get CormorantGaramond-VF.ttf "$GF/ofl/cormorantgaramond/CormorantGaramond[wght].ttf"
get CormorantGaramond-Italic-VF.ttf "$GF/ofl/cormorantgaramond/CormorantGaramond-Italic[wght].ttf"
get Caveat-VF.ttf "$GF/ofl/caveat/Caveat[wght].ttf"
