#!/bin/zsh
# Testbank: ./draai.sh [week] [pogingcode] [werkmap]   (week 3, 4 of 5; standaard 4)
set -e
cd "$(dirname "$0")"
WEEK=${1:-4}; SEED=${2:-123456}; W=${3:-$(mktemp -d)}; ID=wpmbec01-wk$WEEK
rm -rf "$W/in" "$W/uit"; mkdir -p "$W/in" "$W/uit"
node maak-sjabloon.js $ID "$SEED" "$W/sjabloon.xlsx" > "$W/casus.json"
node -e 'const i=require(process.argv[1]);console.log("week '$WEEK' · seed "+i.seed+(i.tvt!=null?" · tvt "+(+i.tvt).toFixed(4)+" · ncw "+(+i.ncw).toFixed(2):""))' "$W/casus.json"
if [ "$WEEK" = 4 ]; then
  K=$(node -e 'console.log(Math.floor(require(process.argv[1]).tvt))' "$W/casus.json")
  TVT=$(node -e 'console.log(require(process.argv[1]).tvt)' "$W/casus.json")
  python3 vul.py "$W/sjabloon.xlsx" "$W/in" "$K" "$TVT" >/dev/null
else
  python3 vul$WEEK.py "$W/sjabloon.xlsx" "$W/in" "$W/casus.json"
fi
soffice --headless --calc --convert-to xlsx --outdir "$W/uit" "$W"/in/*.xlsx >/dev/null 2>&1
node controleer.js "$W/uit" $ID
