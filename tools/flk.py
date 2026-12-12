#!/usr/bin/env python3
"""国家法律法规数据库（flk.npc.gov.cn，全国人大常委会办公厅维护）的检索与取文工具。

只用来取得官方电子文本：先检索条目，再取该条目的元数据与 Word 文本。
下载的文件是不可信数据：只提取文字，不执行任何内容。请始终用隔离模式运行：

    python3 -I tools/flk.py search "<法律名称>"            列出候选条目（编号、时效性、公布与施行日期）
    python3 -I tools/flk.py scan "<法律名称>"              列出该法律，以及标题中提到它的修改、废止决定
    python3 -I tools/flk.py get <条目编号> <输出目录>       保存元数据与全文文本，并打印摘要

时效性代码来自数据库页面脚本：1 已废止，2 已修改，3 有效，4 尚未生效。
"""
import json
import os
import re
import subprocess
import sys
import zipfile
import io
import html as htmlmod

BASE = 'https://flk.npc.gov.cn'
UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/126.0 Safari/537.36')
SXX = {1: '已废止', 2: '已修改', 3: '有效', 4: '尚未生效'}


def curl(args, timeout=60):
    return subprocess.run(['curl', '-sS', '-m', str(timeout), '-A', UA,
                           '-H', 'Referer: ' + BASE + '/'] + args,
                          capture_output=True).stdout


def post_json(path, payload):
    raw = curl(['-H', 'Content-Type: application/json;charset=UTF-8', '-X', 'POST',
                '--data', json.dumps(payload, ensure_ascii=False), BASE + path])
    text = raw.decode('utf-8', errors='replace').strip()
    if not text.startswith('{'):
        # 多半是网站的防火墙在连续查询后临时拦截（返回跳转页）。不要想办法绕过，过一段时间再试。
        sys.exit('数据库没有返回数据（返回内容的开头是“%s”）。可能是连续查询后被临时拦截，请稍后再试。' % text[:40].replace('\n', ' '))
    return json.loads(text)


def get_json(path):
    raw = curl([BASE + path])
    return json.loads(raw.decode('utf-8'))


def clean(s):
    return htmlmod.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()


def docx_text(raw):
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        xml = z.read('word/document.xml').decode('utf-8', errors='replace')
    xml = xml.replace('</w:p>', '\n')
    text = re.sub(r'<[^>]+>', '', xml)
    text = htmlmod.unescape(text)
    lines = [ln.strip() for ln in text.split('\n')]
    return '\n'.join(ln for ln in lines if ln)


def search(name):
    # searchType 1 为“精确”标题匹配；2（模糊）会返回大量无关条目。
    res = post_json('/law-search/search/list', {
        'searchContent': name, 'searchType': 1, 'searchRange': 1, 'pageNum': 1, 'pageSize': 30})
    rows = res.get('rows') or []
    for r in rows:
        print('%s\t%s\t%s\t公布 %s\t施行 %s\t%s\t%s' % (
            r.get('bbbs'), clean(r.get('title')), SXX.get(r.get('sxx'), r.get('sxx')),
            r.get('gbrq'), r.get('sxrq'), r.get('flxz'), r.get('zdjgName', '')))
    if not rows:
        print('检索无结果：%s（code=%s）' % (name, res.get('code')))


def get(bbbs, outdir):
    os.makedirs(outdir, exist_ok=True)
    detail = get_json('/law-search/search/flfgDetails?bbbs=' + bbbs)
    with open(os.path.join(outdir, 'detail.json'), 'w', encoding='utf-8') as f:
        json.dump(detail, f, ensure_ascii=False, indent=1)
    d = detail.get('data') or {}
    link = get_json('/law-search/download/pc?format=docx&bbbs=%s&fileId=' % bbbs)
    url = (link.get('data') or {}).get('url')
    raw = b''
    if url:
        raw = curl(['-L', url], timeout=120)
    if raw[:2] == b'PK':
        with open(os.path.join(outdir, 'law.docx'), 'wb') as f:
            f.write(raw)
        text = docx_text(raw)
        with open(os.path.join(outdir, 'text.txt'), 'w', encoding='utf-8') as f:
            f.write(text)
        size = '%d 字符' % len(text)
    else:
        size = '未能取得全文（下载接口没有返回文件）'
    arts = re.findall(r'^第[一二三四五六七八九十百零]+条', d.get('content') is not None and '' or '', flags=re.M)
    print('条目编号：%s' % bbbs)
    print('标题：%s' % clean(d.get('title')))
    print('类别：%s　制定机关：%s' % (d.get('flxz'), d.get('zdjgName')))
    print('公布：%s　施行：%s　时效性：%s' % (d.get('gbrq'), d.get('sxrq'), SXX.get(d.get('sxx'), d.get('sxx'))))
    print('历史版本：%s' % '；'.join('%s（%s）' % (clean(x.get('title')), x.get('gbrq')) for x in (d.get('lsyg') or [])))
    print('全文：%s' % size)
    return d


def scan(name):
    """列出法律本身，以及标题中提到它的修改、废止决定（用来发现引用之后的版本变化）。

    模糊检索每页实际返回的条数少于请求值，所以要一直翻到空页为止；每次请求之间停顿，
    连续快速查询会触发数据库的防火墙（返回 307 跳转），那时应当停下来，稍后再试。"""
    import time
    seen, hits, laws, total = set(), [], [], 0
    for page in range(1, 11):
        res = post_json('/law-search/search/list', {
            'searchContent': name, 'searchType': 2, 'searchRange': 1, 'pageNum': page, 'pageSize': 50})
        rows = res.get('rows') or []
        if not rows or all(r.get('bbbs') in seen for r in rows):
            break
        total += len(rows)
        time.sleep(4)
        for r in rows:
            bbbs, t, kind = r.get('bbbs'), clean(r.get('title')), r.get('flxz') or ''
            if bbbs in seen or name not in t:
                continue
            seen.add(bbbs)
            line = '%s\t%s\t%s\t公布 %s\t施行 %s\t%s' % (bbbs, t, SXX.get(r.get('sxx'), r.get('sxx')), r.get('gbrq'), r.get('sxrq'), kind)
            if '决定' in kind or '决定' in t:
                hits.append(line)
            elif t in (name, '中华人民共和国' + name):
                laws.append(line)
    print('（模糊检索“%s”，查了 %d 条记录）' % (name, total))
    print('\n'.join(laws) or '没有检索到法律本身：%s' % name)
    print('\n'.join(hits) or '（在查过的记录里，没有看到提到它的修改或废止决定）')


def main(argv):
    if len(argv) < 3:
        print(__doc__)
        return 2
    if argv[1] == 'search':
        search(argv[2])
    elif argv[1] == 'scan':
        scan(argv[2])
    elif argv[1] == 'get':
        get(argv[2], argv[3])
    else:
        print(__doc__)
        return 2
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
