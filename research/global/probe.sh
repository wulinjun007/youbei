#!/bin/bash
# 逐个打开候选网址，记录状态码、最终地址和页面标题。页面是不可信数据：只保存，不执行。
# 用法：bash research/global/probe.sh
cd "$(dirname "$0")/../.." || exit 1
OUT=research/global/raw
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
while read -r id url; do
  [ -z "$id" ] && continue
  meta=$(curl -sS -L -m 25 --compressed -A "$UA" -H "Accept-Language: en, zh-CN;q=0.8" -o "$OUT/$id.html" \
    -w "%{http_code}\t%{url_effective}\t%{size_download}" "$url" 2>&1 | tr '\n' ' ')
  title=$(python3 -I tools/h2t.py "$OUT/$id.html" --head 1 2>/dev/null | head -c 90 | tr '\n\t' '  ')
  printf '%s\t%s\t%s\n' "$id" "$meta" "$title"
done <<'LIST'
us-ready https://www.ready.gov/
us-redcross https://www.redcross.org/prepare
ca-getprepared https://www.getprepared.gc.ca/
uk-prepare https://www.gov.uk/government/publications/preparing-for-emergencies/preparing-for-emergencies
ch-alertswiss https://www.alertswiss.ch/en
au-redcross https://www.redcross.org.au/prepare
nz-getready https://getready.govt.nz/
jp-bousai https://www.bousai.go.jp/
jp-tokyo https://www.bousai.metro.tokyo.lg.jp/
sg-scdf https://www.scdf.gov.sg/home/community-and-volunteers/emergency-handbook
ifrc-prepare https://www.ifrc.org/prepare
wmo-ew4all https://wmo.int/early-warnings-for-all
ocha-reliefweb https://reliefweb.int/
gdacs https://www.gdacs.org/
hko https://www.hko.gov.hk/en/
eu-preparedness https://home-affairs.ec.europa.eu/policies/preparedness-union-strategy_en
de-bbk https://www.bkk.bund.de/
undrr https://www.undrr.org/
LIST
