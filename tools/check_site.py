#!/usr/bin/env python3
"""原型的自动检查：内部链接与锚点、重复 id、基本结构、颜色对比度、页面体积。

只读取本地原型目录里的文件，输出一张检查结果表。
用法：python3 -I tools/check_site.py <原型目录>
"""
import gzip
import os
import re
import sys
from html.parser import HTMLParser

VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
CHECK_TAGS = {'a', 'p', 'ul', 'ol', 'li', 'div', 'span', 'section', 'h1', 'h2', 'h3', 'h4', 'dl', 'dt', 'dd',
              'table', 'thead', 'tbody', 'tr', 'th', 'td', 'label', 'button', 'fieldset', 'legend', 'form',
              'main', 'header', 'footer', 'nav', 'details', 'summary', 'title', 'head', 'body', 'html',
              'select', 'option', 'textarea', 'caption', 'noscript', 'style', 'script'}


class Doc(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids, self.hrefs, self.stack, self.errors = [], [], [], []
        self.title = ''
        self.lang = None
        self.viewport = False
        self.h1 = 0
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            self.ids.append(a['id'])
        if tag == 'a' and a.get('href'):
            self.hrefs.append(a['href'])
        if tag == 'html':
            self.lang = a.get('lang')
        if tag == 'meta' and a.get('name') == 'viewport':
            self.viewport = True
        if tag == 'h1':
            self.h1 += 1
        if tag == 'title':
            self.in_title = True
        if tag in CHECK_TAGS:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag in CHECK_TAGS:
            if tag in self.stack:
                while self.stack and self.stack[-1] != tag:
                    self.errors.append('未闭合的 <%s>' % self.stack.pop())
                self.stack.pop()
            else:
                self.errors.append('多余的 </%s>' % tag)

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def rel_lum(hexcolor):
    c = [int(hexcolor[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    c = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contrast(a, b):
    la, lb = rel_lum(a), rel_lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def variables(css, block):
    m = re.search(block, css, flags=re.S)
    return dict(re.findall(r'--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})', m.group(1))) if m else {}


def main(argv):
    root = argv[1].rstrip('/')
    docs, problems = {}, []
    for name in sorted(os.listdir(root)):
        if not name.endswith('.html'):
            continue
        with open(os.path.join(root, name), encoding='utf-8') as f:
            raw = f.read()
        d = Doc()
        d.feed(raw)
        d.close()
        docs[name] = d
        dup = sorted({i for i in d.ids if d.ids.count(i) > 1})
        if dup:
            problems.append('%s：重复的 id %s' % (name, dup))
        if d.lang != 'zh-CN':
            problems.append('%s：lang 不是 zh-CN' % name)
        if not d.viewport:
            problems.append('%s：缺少 viewport' % name)
        if not d.title.strip():
            problems.append('%s：缺少标题' % name)
        if d.h1 != 1:
            problems.append('%s：h1 的个数是 %d' % (name, d.h1))
        for e in d.errors:
            problems.append('%s：%s' % (name, e))
        for e in d.stack:
            problems.append('%s：文件末尾仍未闭合 <%s>' % (name, e))
        if 'id="main"' in raw and not re.search(r'class="skip"', raw):
            problems.append('%s：缺少跳转链接' % name)
    # 链接与锚点
    for name, d in docs.items():
        for href in d.hrefs:
            if re.match(r'^(https?:|tel:|mailto:)', href):
                continue
            target, _, anchor = href.partition('#')
            tname = os.path.normpath(os.path.join(os.path.dirname(name), target)) if target else name
            if tname and not os.path.exists(os.path.join(root, tname)):
                problems.append('%s：链接指向不存在的文件 %s' % (name, href))
            elif anchor and tname in docs and anchor not in docs[tname].ids:
                problems.append('%s：锚点不存在 %s' % (name, href))
    # 图片与视频：文件存在、alt 与尺寸齐全、视频有字幕且不自动播放
    media_report = []
    for name in sorted(docs):
        with open(os.path.join(root, name), encoding='utf-8') as f:
            raw = f.read()
        for tag in re.findall(r'<img\b[^>]*>', raw):
            attrs = dict(re.findall(r'([a-zA-Z-]+)="([^"]*)"', tag))
            src = attrs.get('src', '')
            if not src:
                problems.append('%s：<img> 缺少 src' % name)
                continue
            if not os.path.exists(os.path.join(root, src)):
                problems.append('%s：图片不存在 %s' % (name, src))
            if 'alt' not in attrs:
                problems.append('%s：图片缺少 alt %s' % (name, src))
            for dim in ('width', 'height'):
                if dim not in attrs:
                    problems.append('%s：图片缺少 %s %s（避免加载时跳动）' % (name, dim, src))
        for block in re.findall(r'<video\b[^>]*>.*?</video>', raw, flags=re.S):
            open_tag = re.match(r'<video\b[^>]*>', block).group(0)
            attrs = dict(re.findall(r'([a-zA-Z-]+)="([^"]*)"', open_tag))
            if 'autoplay' in open_tag:
                problems.append('%s：视频设置了 autoplay，应改为用户自己点播放' % name)
            if not re.search(r'\bcontrols\b', open_tag):
                problems.append('%s：视频缺少 controls' % name)
            poster = attrs.get('poster')
            if not poster or not os.path.exists(os.path.join(root, poster)):
                problems.append('%s：视频封面不存在 %s' % (name, poster))
            for tag in re.findall(r'<(?:source|track)\b[^>]*>', block):
                a = dict(re.findall(r'([a-zA-Z-]+)="([^"]*)"', tag))
                src = a.get('src', '')
                if not src or not os.path.exists(os.path.join(root, src)):
                    problems.append('%s：视频或字幕文件不存在 %s' % (name, src))
            if not re.search(r'kind="captions"', block):
                problems.append('%s：视频缺少字幕（kind="captions"）' % name)
            if '文字稿' not in block and 'transcript' not in block:
                problems.append('%s：视频周边没有文字稿' % name)
    print('== 图片与视频 ==')
    for sub in ('img', 'video'):
        d = os.path.join(root, 'assets', sub)
        if os.path.isdir(d):
            files = sorted(os.listdir(d))
            total = sum(os.path.getsize(os.path.join(d, f)) for f in files)
            for f in files:
                size = os.path.getsize(os.path.join(d, f))
                media_report.append('%-28s %8.1f KB %s' % ('assets/%s/%s' % (sub, f), size / 1024,
                                                           '（视频超过 3 MB 预算）' if sub == 'video' and f.endswith('.mp4') and size > 3 * 1024 * 1024 else ''))
            media_report.append('%-28s %8.1f KB' % ('assets/%s 合计' % sub, total / 1024))
    print('\n'.join(media_report))

    # 对比度
    with open(os.path.join(root, 'assets', 'style.css'), encoding='utf-8') as f:
        css = f.read()
    pairs = [
        ('正文 / 页面底色', 'fg', 'bg', 4.5), ('次要文字 / 页面底色', 'muted', 'bg', 4.5),
        ('次要文字 / 面板底色', 'muted', 'panel', 4.5), ('正文 / 面板底色', 'fg', 'panel', 4.5),
        ('链接 / 页面底色', 'link', 'bg', 4.5), ('链接 / 面板底色', 'link', 'panel', 4.5),
        ('主要按钮文字 / 按钮底色', 'on-accent', 'accent', 4.5),
        ('紧急按钮文字 / 按钮底色', 'on-urgent', 'urgent', 4.5),
        ('应急强调文字 / 页面底色', 'urgent', 'bg', 4.5),
        ('草稿徽标', 'draft-fg', 'draft-bg', 4.5), ('已审核徽标', 'ok-fg', 'ok-bg', 4.5),
        ('提示徽标', 'warn-fg', 'warn-bg', 4.5), ('停止徽标', 'stop-fg', 'stop-bg', 4.5),
        ('原型声明条', 'warn-fg', 'warn-bg', 4.5),
        ('焦点框 / 页面底色（非文字，3:1）', 'focus', 'bg', 3.0),
        ('分隔线与边框 / 页面底色（非文字，3:1）', 'line', 'bg', 3.0),
        ('分隔线与边框 / 面板底色（非文字，3:1）', 'line', 'panel', 3.0),
    ]
    print('== 对比度 ==')
    for label, block in (('浅色', r':root\s*\{(.*?)\}'), ('深色', r'prefers-color-scheme:\s*dark\s*\)\s*\{\s*:root\s*\{(.*?)\}')):
        v = variables(css, block)
        for text, fg, bg, need in pairs:
            if fg in v and bg in v:
                ratio = contrast(v[fg], v[bg])
                print('%s　%-34s %5.2f:1　%s' % (label, text, ratio, '通过' if ratio >= need else '不通过（需要 %.1f）' % need))
    # 体积
    print('== 页面体积（HTML + 样式 + 脚本，gzip 之后） ==')
    css_js = gzip.compress(css.encode('utf-8'))
    with open(os.path.join(root, 'assets', 'app.js'), encoding='utf-8') as f:
        js = gzip.compress(f.read().encode('utf-8'))
    for name in docs:
        with open(os.path.join(root, name), 'rb') as f:
            html = f.read()
        gz = len(gzip.compress(html)) + (0 if name == 'offline.html' else len(css_js) + len(js))
        print('%-24s 原始 %5d 字节　gzip 合计 %4d 字节 %s' % (name, len(html), gz, '（超过 60 KB 预算）' if gz > 60000 else ''))
    print('样式 %.1f KB + 脚本 %.1f KB（gzip）' % (len(css_js) / 1024, len(js) / 1024))
    print('== 结构问题 ==')
    print('\n'.join(problems) if problems else '没有发现：内部链接与锚点全部有效；没有重复的 id；每页一个 h1；标签配对完整。')
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
