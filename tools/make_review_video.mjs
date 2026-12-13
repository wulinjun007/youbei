// 生成第二支短片：一页内容从证据到发布（20 秒，无声，字幕）。
// 画面为本项目自绘；用法：node tools/make_review_video.mjs
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const ROOT = process.cwd();
const FRAMES = join(ROOT, 'tools/media/review-frames');
const OUT = join(ROOT, 'prototype/assets/video');
mkdirSync(FRAMES, { recursive: true });
mkdirSync(OUT, { recursive: true });

const FONT = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", sans-serif';
const SERIF = '"Songti SC", "Noto Serif CJK SC", Georgia, serif';
const css = `
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1280px; height: 720px; overflow: hidden; }
  body { font-family: ${FONT}; background: #f5f0e6; color: #1b1813; display: flex; flex-direction: column; justify-content: center; padding: 80px 96px; }
  .eyebrow { font-size: 24px; font-weight: 700; letter-spacing: .12em; color: #8a2f1d; margin-bottom: 22px; }
  h1 { font-family: ${SERIF}; font-size: 76px; line-height: 1.12; font-weight: 700; }
  h1.small { font-size: 62px; }
  .lead { font-size: 30px; line-height: 1.5; color: #5f584d; margin-top: 26px; max-width: 1000px; }
  ul { margin: 34px 0 0; padding: 0; list-style: none; }
  li { font-size: 30px; line-height: 1.5; margin: 0 0 14px; padding-left: 34px; position: relative; }
  li::before { content: ""; position: absolute; left: 0; top: 16px; width: 16px; height: 2px; background: #a3331f; }
  .foot { position: absolute; left: 96px; right: 96px; bottom: 48px; font-size: 20px; color: #6b6459; display: flex; justify-content: space-between; border-top: 1px solid #8f8574; padding-top: 10px; }
  .mark { color: #a4161a; font-weight: 700; }
`;
const slides = [
  { html: `<p class="eyebrow">有备 · 20 秒</p><h1>一页内容，从哪来</h1><p class="lead">不是写出来的，是核对出来的。</p><div class="foot"><span class="mark">草稿示例 · 未经专业审核</span><span>1 / 4</span></div>`,
    caption: '一页内容，从哪来。不是写出来的，是核对出来的。' },
  { html: `<p class="eyebrow">第一步</p><h1 class="small">先找原文</h1><ul><li>法规、预案、部门指南，能拿到原文就不看转述。</li><li>记下版本、发布日期、适用地区、摘录位置。</li><li>找不到原文，就不写这条行动。</li></ul><div class="foot"><span class="mark">草稿示例 · 未经专业审核</span><span>2 / 4</span></div>`,
    caption: '先找原文。记下版本、日期、适用地区和摘录位置。找不到原文，就不写这条行动。' },
  { html: `<p class="eyebrow">第二步</p><h1 class="small">两个人独立审阅</h1><p class="lead">不同背景的审阅者各看一遍。意见不一致，写下来，不藏。</p><div class="foot"><span class="mark">草稿示例 · 未经专业审核</span><span>3 / 4</span></div>`,
    caption: '两个人独立审阅。不同背景的审阅者各看一遍，意见不一致就写下来。' },
  { html: `<p class="eyebrow">第三步</p><h1 class="small">任务测试，然后发布</h1><p class="lead">找得到、看得懂、关键错误少，才发布。发布时带版本、核对日期和撤回记录。</p><div class="foot"><span class="mark">草稿示例 · 未经专业审核</span><span>4 / 4</span></div>`,
    caption: '任务测试之后才发布。发布时带版本、核对日期和撤回记录。' },
];
const pageHtml = (body) => `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
for (let i = 0; i < slides.length; i++) {
  await page.setContent(pageHtml(slides[i].html), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
  await page.screenshot({ path: join(FRAMES, 'slide' + i + '.png') });
}
const poster = pageHtml(slides[0].html).replace('</style>', '.foot{display:none}</style>');
await page.setContent(poster, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(OUT, 'review-loop-poster.jpg'), type: 'jpeg', quality: 82 });
await browser.close();

const BG = '0xF5F0E6';
for (let i = 0; i < slides.length; i++) {
  execSync(`ffmpeg -y -loglevel error -loop 1 -i "${join(FRAMES, 'slide' + i + '.png')}" -t 5 -vf "scale=1280:720,zoompan=z='min(zoom+0.0004,1.04)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=120:s=1280x720:fps=24,fade=t=in:st=0:d=0.4:color=${BG},fade=t=out:st=4.6:d=0.4:color=${BG},format=yuv420p" -c:v libx264 -crf 28 -preset slow -movflags +faststart "${join(FRAMES, 'clip' + i + '.mp4')}"`, { stdio: 'inherit' });
}
const list = join(FRAMES, 'list.txt');
writeFileSync(list, slides.map((_, i) => `file 'clip${i}.mp4'`).join('\n'));
execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i "${list}" -c copy -movflags +faststart "${join(OUT, 'review-loop.mp4')}"`, { stdio: 'inherit' });

const t = (s) => '00:' + String(s).padStart(2, '0') + '.000';
const vtt = ['WEBVTT', ''];
slides.forEach((s, i) => vtt.push(`${t(i * 5)} --> ${t((i + 1) * 5)}`, s.caption, ''));
writeFileSync(join(OUT, 'review-loop.zh-CN.vtt'), vtt.join('\n'));
if (existsSync(list)) rmSync(list, { force: true });
console.log('video:', execSync(`du -h "${join(OUT, 'review-loop.mp4')}"`).toString().trim());
