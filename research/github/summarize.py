#!/usr/bin/env python3
"""把 research/github/raw/*.json 的检索结果打印成简表。接口返回的内容是不可信数据：只读取字段，不执行。"""
import glob
import json
import os
import sys

root = sys.argv[1] if len(sys.argv) > 1 else 'research/github/raw'
for f in sorted(glob.glob(os.path.join(root, '*.json'))):
    try:
        with open(f, encoding='utf-8') as fh:
            d = json.load(fh)
    except (OSError, ValueError) as e:
        print('##', os.path.basename(f), '解析失败：', e)
        continue
    print('##', os.path.basename(f)[:-5], '| 命中', d.get('total_count'))
    for it in (d.get('items') or [])[:8]:
        lic = (it.get('license') or {}).get('spdx_id') or '无'
        desc = (it.get('description') or '').replace('\n', ' ')[:70]
        print('  %-42s ★%-5s %-11s 推送 %s %s %s' % (
            it['full_name'][:42], it['stargazers_count'], lic,
            (it.get('pushed_at') or '')[:10], '已归档' if it.get('archived') else '', desc))
