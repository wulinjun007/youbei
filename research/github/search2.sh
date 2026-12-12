#!/bin/bash
# 第二批补充检索（第一批之后另存）。用法：bash research/github/search2.sh
cd "$(dirname "$0")/../.." || exit 1
OUT=research/github/raw
mkdir -p "$OUT"
q() { gh api -X GET search/repositories -f q="$1" -f sort=stars -f order=desc -f per_page=8 > "$OUT/$2.json" 2>/dev/null || echo "[$2] 失败"; sleep 2.5; }
q "common alerting protocol" en-cap
q "redcross first aid app" en-redcross
q "anti fraud scam detection" en-antifraud
q "反诈 诈骗" zh-antifraud
q "earthquake early warning" en-eew
q "missing persons reunification" en-reunify
q "emergency handbook" en-handbook
q "civil defense preparedness app" en-civildef
