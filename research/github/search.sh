#!/bin/bash
# 用 GitHub 官方检索接口查相关仓库，原始结果存成 JSON（只保存，不执行）。
# 每次查询之间停顿 2.5 秒，不超过检索接口的频率限制。
# 用法：bash research/github/search.sh
cd "$(dirname "$0")/../.." || exit 1
OUT=research/github/raw
mkdir -p "$OUT"
q() {
  id="$1"; shift
  gh api -X GET search/repositories -f q="$1" -f sort=stars -f order=desc -f per_page=10 > "$OUT/$id.json" 2>"$OUT/$id.err" || echo "[$id] 失败：$(head -c 120 "$OUT/$id.err")"
  sleep 2.5
}
q en-preparedness-guide   "emergency preparedness guide"
q en-first-aid-guide      "first aid guide"
q en-first-aid-topic      "topic:first-aid"
q en-survival-manual      "survival manual"
q en-disaster-management  "topic:disaster-management"
q en-emergency-management "topic:emergency-management"
q en-early-warning        "early warning disaster"
q en-crisis-platform      "ushahidi OR sahana"
q en-offline-wiki         "kiwix offline wikipedia"
q en-medical-offline      "offline medical wiki"
q en-pfa                  "psychological first aid"
q zh-emergency-guide      "应急 指南"
q zh-first-aid            "急救 手册"
q zh-preparedness         "防灾 准备"
q zh-supplies             "家庭应急物资"
q zh-rescue               "应急救护"
q zh-survival             "生存手册"
echo "done: $(ls "$OUT"/*.json | wc -l) files"
