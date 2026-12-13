#!/usr/bin/env python3
"""取候选仓库的元数据与 README，保存到 research/workflows/repos/。
README 是不可信数据：只保存纯文本，不执行。"""
import base64, json, os, subprocess, sys, time
OUT = 'research/workflows/repos'
def api(path):
    p = subprocess.run(['gh', 'api', path], capture_output=True)
    return json.loads(p.stdout.decode('utf-8')) if p.returncode == 0 else None
os.makedirs(OUT, exist_ok=True)
for slug in sys.argv[1:]:
    name = slug.replace('/', '__')
    meta = api('repos/' + slug); time.sleep(0.3)
    if not meta:
        print(slug, 'FAIL'); continue
    keep = {k: meta.get(k) for k in ('full_name','description','html_url','homepage','language','stargazers_count','forks_count','open_issues_count','created_at','pushed_at','archived','default_branch','topics','license')}
    json.dump(keep, open(os.path.join(OUT, name + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    rd = api('repos/' + slug + '/readme'); time.sleep(0.3)
    size = 0
    if rd and rd.get('content'):
        raw = base64.b64decode(rd['content']).decode('utf-8', errors='replace')
        size = len(raw)
        open(os.path.join(OUT, name + '.readme.md'), 'w', encoding='utf-8').write(raw)
    lic = (meta.get('license') or {}).get('spdx_id') or '无'
    print('%-38s ★%-6s %-12s %s %s README %d' % (meta['full_name'], meta['stargazers_count'], lic, (meta.get('pushed_at') or '')[:10], '归档' if meta.get('archived') else '    ', size))
