#!/bin/bash
# 中国政府网站内检索（官方检索接口），只用来“找到官方页面的地址”。
# 找到地址后仍需逐页抓取原文，检索结果本身不作为证据。
# 用法：tools/govsearch.sh <检索类型> <关键词> [条数]
set -u
T="$1"; Q="$2"; N="${3:-8}"
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
curl -sS -m 30 -A "$UA" -G "https://sousuo.www.gov.cn/search-gov/data" \
  --data-urlencode "t=$T" --data-urlencode "q=$Q" --data-urlencode "p=1" \
  --data-urlencode "n=$N" --data-urlencode "sort=score" --data-urlencode "sortType=1" \
  --data-urlencode "searchfield=title" 2>/dev/null \
  | jq -r '.searchVO.listVO[]? | [.pubtimeStr, .title, .url] | @tsv' 2>/dev/null \
  | sed 's/<em>//g; s/<\/em>//g'
