#!/usr/bin/env python3
"""逐个取得候选仓库的元数据与说明文件（README），保存到 research/github/repos/。

README 和描述是别人写的内容，属于不可信数据：只保存成纯文本、只读取字段，不执行任何内容。
用法：python3 -I research/github/fetch_repos.py owner/repo [owner/repo …]
"""
import base64
import json
import os
import subprocess
import sys
import time

OUT = 'research/github/repos'


def api(path):
    p = subprocess.run(['gh', 'api', path], capture_output=True)
    if p.returncode != 0:
        return None
    return json.loads(p.stdout.decode('utf-8'))


def main(argv):
    os.makedirs(OUT, exist_ok=True)
    for i, slug in enumerate(argv):
        name = slug.replace('/', '__')
        meta = api('repos/' + slug)
        time.sleep(0.4)
        if not meta:
            print('%-46s 取不到元数据' % slug)
            continue
        with open(os.path.join(OUT, name + '.json'), 'w', encoding='utf-8') as f:
            json.dump({k: meta.get(k) for k in (
                'full_name', 'description', 'html_url', 'homepage', 'language', 'stargazers_count', 'forks_count',
                'open_issues_count', 'created_at', 'pushed_at', 'updated_at', 'archived', 'disabled', 'is_template',
                'default_branch', 'topics', 'license', 'owner')}, f, ensure_ascii=False, indent=1)
        readme = api('repos/' + slug + '/readme')
        time.sleep(0.4)
        size = 0
        if readme and readme.get('content'):
            raw = base64.b64decode(readme['content']).decode('utf-8', errors='replace')
            size = len(raw)
            with open(os.path.join(OUT, name + '.readme.txt'), 'w', encoding='utf-8') as f:
                f.write(raw)
        lic = (meta.get('license') or {}).get('spdx_id') or '无'
        print('%-44s ★%-5s fork %-4s %s 创建 %s 推送 %s %s语言 %s README %d 字' % (
            meta['full_name'], meta['stargazers_count'], meta['forks_count'], lic,
            (meta.get('created_at') or '')[:10], (meta.get('pushed_at') or '')[:10],
            '已归档 ' if meta.get('archived') else '', meta.get('language'), size))
        if i % 8 == 7:
            time.sleep(2)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
