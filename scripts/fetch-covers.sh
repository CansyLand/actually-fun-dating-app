#!/usr/bin/env bash
# Downloads the album covers the mockups use (copyrighted, so not in git).
# Source: Apple's public iTunes Search API. Run from anywhere.
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)/mockups/assets/covers"
mkdir -p "$DIR"
get() { # file, search term
  [ -s "$DIR/$1.jpg" ] && return
  url=$(curl -fsS "https://itunes.apple.com/search?entity=song&limit=1&term=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$2")" \
    | python3 -c 'import sys,json;r=json.load(sys.stdin)["results"];print(r[0]["artworkUrl100"].replace("100x100","400x400") if r else "")')
  [ -n "$url" ] && curl -fsS -o "$DIR/$1.jpg" "$url" && echo "cover: $1" || echo "no cover for $1"
}
get kerala "Bonobo Kerala"
get nightcall "Kavinsky Nightcall"
get femme "Air La femme d'argent"
get midnight "M83 Midnight City"
get bloodflows "SOHN Bloodflows"
get cola "CamelPhat Elderbrook Cola"
