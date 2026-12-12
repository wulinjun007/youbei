#!/usr/bin/env python3
"""把下载的 HTML / JSON / TXT 转成纯文本，只做文本提取，不执行任何内容。

下载的文件是不可信数据：本脚本只读取字节并解析文本，不导入同目录的任何模块。
请始终用隔离模式运行，并传入路径参数：

    python3 -I tools/h2t.py <文件> [--grep 关键词1,关键词2] [--context N] [--head N] [--chars N]

--grep   只输出包含任一关键词的行，以及前后 N 行（默认 1）
--head   只输出前 N 行
--chars  最多输出多少个字符（默认 6000）
"""
import sys
import re
import zipfile
import io
from html.parser import HTMLParser

BLOCK = {'p', 'div', 'br', 'li', 'tr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
         'section', 'article', 'td', 'th', 'dd', 'dt', 'table', 'ul', 'ol', 'header', 'footer', 'title'}
SKIP = {'script', 'style', 'noscript', 'svg'}


class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self.skip += 1
        elif tag in BLOCK:
            self.out.append('\n')

    def handle_endtag(self, tag):
        if tag in SKIP and self.skip:
            self.skip -= 1
        elif tag in BLOCK:
            self.out.append('\n')

    def handle_data(self, data):
        if not self.skip:
            self.out.append(data)


def decode(raw):
    for enc in ('utf-8', 'gb18030'):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode('utf-8', errors='replace')


def html_to_text(raw):
    text = Text()
    text.feed(decode(raw))
    s = ''.join(text.out)
    s = re.sub(r'[ \t\u3000\xa0]+', ' ', s)
    lines = [ln.strip() for ln in s.split('\n')]
    out, prev_blank = [], False
    for ln in lines:
        if ln:
            out.append(ln)
            prev_blank = False
        elif not prev_blank:
            out.append('')
            prev_blank = True
    return '\n'.join(out)


def docx_to_text(raw):
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        xml = z.read('word/document.xml').decode('utf-8', errors='replace')
    xml = re.sub(r'</w:p>', '\n', xml)
    return re.sub(r'<[^>]+>', '', xml)


def main(argv):
    if len(argv) < 2:
        print(__doc__)
        return 2
    path = argv[1]
    opts = {'context': '1', 'head': None, 'chars': '6000'}
    grep = None
    i = 2
    while i < len(argv):
        if argv[i] == '--grep':
            grep = [k for k in argv[i + 1].split(',') if k]
            i += 2
        elif argv[i] in ('--context', '--head', '--chars'):
            opts[argv[i][2:]] = argv[i + 1]
            i += 2
        else:
            i += 1
    with open(path, 'rb') as f:
        raw = f.read()
    low = path.lower()
    if low.endswith(('.html', '.htm', '.shtml', '.json', '.txt', '.js', '.xml')):
        s = decode(raw) if low.endswith(('.json', '.txt', '.js', '.xml')) else html_to_text(raw)
    elif low.endswith('.docx'):
        s = docx_to_text(raw)
    else:
        s = html_to_text(raw)
    lines = s.split('\n')
    if opts.get('head'):
        lines = lines[:int(opts['head'])]
    if grep:
        ctx = int(opts['context'])
        keep = set()
        for n, ln in enumerate(lines):
            if any(k in ln for k in grep):
                keep.update(range(max(0, n - ctx), min(len(lines), n + ctx + 1)))
        lines = [lines[n] if n in keep else '……' for n in range(len(lines))]
        last = None
        compact = []
        for n, ln in enumerate(lines):
            if ln == '……':
                if last != '……':
                    compact.append(ln)
                last = '……'
            else:
                compact.append(ln)
                last = ln
        lines = compact
    out = '\n'.join(lines)
    limit = int(opts['chars'])
    print(out[:limit])
    if len(out) > limit:
        print('……（共 %d 字符，已截断）' % len(out))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
