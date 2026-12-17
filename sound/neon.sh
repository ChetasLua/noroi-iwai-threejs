#!/bin/bash
# neon.sh <dir> [effort]: run one Gemini 4 Neon agent (Antigravity CLI, $AGY) on <dir>/prompt.txt; it sees only
# a temporary copy of the other files in <dir> (media to watch or hear) and writes its answer to <dir>/out.txt
cd "$1" || exit 1; W=$(mktemp -d /tmp/neonXXXX); find . -maxdepth 1 -type f ! -name prompt.txt ! -name out.txt -exec cp {} $W/ \;; P="$(cat prompt.txt)"; D=$PWD; cd $W
"${AGY:-$HOME/.gemini/bin/agy}" -p "$P" --model "gemini-4-neon-${2:-high}" --output-format text --print-timeout 900s > "$D/out.txt" 2> "$D/err.txt"; echo "$(basename $D) rc=$? $(wc -c < $D/out.txt) bytes"; rm -rf $W
