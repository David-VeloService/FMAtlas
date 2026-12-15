#!/bin/zsh
# Testbank: sjabloon maken, varianten vullen, LibreOffice laten rekenen, controle draaien.
set -e
cd "$(dirname "$0")"
SEED=${1:-123456}; W=${2:-$(mktemp -d)}
mkdir -p "$W/in" "$W/uit"; rm -rf "$W/in" "$W/uit"; mkdir -p "$W/in" "$W/uit"
INFO=$(node maak-sjabloon.js "$SEED" "$W/sjabloon.xlsx")
K=$(node -e 'const i=JSON.parse(process.argv[1]);console.log(Math.floor(i.tvt))' "$INFO")
TVT=$(node -e 'console.log(JSON.parse(process.argv[1]).tvt)' "$INFO")
echo "seed $SEED · tvt $TVT · $(node -e 'console.log("ncw "+JSON.parse(process.argv[1]).ncw)' "$INFO")"
python3 vul.py "$W/sjabloon.xlsx" "$W/in" "$K" "$TVT" >/dev/null
soffice --headless --calc --convert-to xlsx --outdir "$W/uit" "$W"/in/*.xlsx >/dev/null 2>&1
node controleer.js "$W/uit"
