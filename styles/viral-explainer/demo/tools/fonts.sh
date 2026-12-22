#!/bin/sh
# Fonts for the Viral Explainer demo (SIL Open Font License 1.1), from google/fonts pinned to one commit, into fonts/.
# Files already there are kept; FORCE=1 fetches them again. build.sh runs it in the prep step.
#   Barlow Condensed (Black/Bold) — kinetic captions, credit slab, logo bug
#   Barlow (Bold/SemiBold/Medium) — evidence-card headline, kicker, source line
set -e
D=$(cd "$(dirname "$0")/.." && pwd)/fonts; mkdir -p "$D"
GF=https://raw.githubusercontent.com/google/fonts/86aced91de05cd4f96a06838124cca45be337b2b
get() {
  [ -s "$D/$1" ] && [ -z "$FORCE" ] && return 0
  curl -fsSL -g --retry 2 -o "$D/download.part" "$2" ||
    { rm -f "$D/download.part"; echo "could not fetch fonts/$1 from $2 (offline, or behind a proxy? curl uses https_proxy)" >&2; exit 1; }
  mv "$D/download.part" "$D/$1"; echo "fonts/$1"
}
get BarlowCondensed-Black.ttf "$GF/ofl/barlowcondensed/BarlowCondensed-Black.ttf"
get BarlowCondensed-Bold.ttf  "$GF/ofl/barlowcondensed/BarlowCondensed-Bold.ttf"
get Barlow-Bold.ttf           "$GF/ofl/barlow/Barlow-Bold.ttf"
get Barlow-SemiBold.ttf       "$GF/ofl/barlow/Barlow-SemiBold.ttf"
get Barlow-Medium.ttf         "$GF/ofl/barlow/Barlow-Medium.ttf"
get OFL-barlowcondensed.txt   "$GF/ofl/barlowcondensed/OFL.txt"
get OFL-barlow.txt            "$GF/ofl/barlow/OFL.txt"
