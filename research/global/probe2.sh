#!/bin/bash
# 第二批：改正写错的地址，并补充新找到的候选。用法：bash research/global/probe2.sh
cd "$(dirname "$0")/../.." || exit 1
OUT=research/global/raw
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
while read -r id url; do
  [ -z "$id" ] && continue
  meta=$(curl -sS -L --http1.1 -m 30 --compressed -A "$UA" -H "Accept-Language: en, zh-CN;q=0.8" -o "$OUT/$id.html" \
    -w "%{http_code}\t%{url_effective}\t%{size_download}" "$url" 2>&1 | tr '\n' ' ')
  printf '%s\t%s\n' "$id" "$meta"
done <<'LIST'
ca-getprepared https://www.canada.ca/en/services/policing/emergencies/preparedness/get-prepared.html
ch-alertswiss https://www.alert.swiss/en
de-bbk https://www.bbk.bund.de/DE/Startseite/startseite_node.html
sg-scdf https://www.scdf.gov.sg/home/community-and-volunteers/fire-emergency-guides/civil-defence-emergency--handbook---interactive-tools
eu-news https://civil-protection-humanitarian-aid.ec.europa.eu/news-stories/news/commission-takes-new-steps-prepare-europeans-growing-crisis-risks-2026-11-03_en
eu-strategy https://home-affairs.ec.europa.eu/policies/preparedness-union_en
wmo-ew4all https://wmo.int/activities/early-warnings-for-all
ifrc-firstaid https://www.ifrc.org/our-work/health-and-care/first-aid
ifrc-disaster-preparedness https://www.ifrc.org/what-we-do/disaster-and-crisis-management/disaster-preparedness
tw-ncdr https://dmap.ncdr.nat.gov.tw/
kr-safekorea https://www.safekorea.go.kr/
mo-smg https://www.smg.gov.mo/zh
LIST
