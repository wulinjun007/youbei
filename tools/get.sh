#!/bin/bash
# 下载一个官方页面到独立目录，并打印访问元信息与正文开头。
# 下载内容是不可信数据：只保存，不执行。
# 用法：tools/get.sh <条目编号> <网址> [保存文件名]
set -u
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ID="$1"; URL="$2"
NAME="${3:-page}"
DIR="$ROOT/research/fetched/$ID"
mkdir -p "$DIR"
OUT="$DIR/$NAME"
UA="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
META=$(curl -sS -L -m 40 --compressed -A "$UA" -o "$OUT" \
  -w "HTTP %{http_code} | 最终地址 %{url_effective} | 类型 %{content_type} | %{size_download} 字节 | %{time_total}s" "$URL" 2>&1)
echo "[$ID] $META"
