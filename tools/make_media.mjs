// 生成说明短片的画面帧、封面与字幕，再用 ffmpeg 合成 mp4。
// 画面是本项目自己绘制的文字与图形，不使用任何外部素材。
// 用法：node tools/make_media.mjs
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');

const ROOT = process.cwd();
const FRAMES = join(ROOT, 'tools/media/frames');
const OUT = join(ROOT, 'prototype/assets/video');
mkdirSync(FRAMES, { recursive: true });
mkdirSync(OUT, { recursive: true });

const FONT = `-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", sans-serif`;

const css = `
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1280px; height: 720px; overflow: hidden; }
  body {
    font-family: ${FONT}; background: #f5f5f7; color: #1d1d1f;
    display: flex; flex-direction: column; justify-content: center; padding: 88px 96px;
  }
  .eyebrow { font-size: 26px; font-weight: 600; letter-spacing: .06em; color: #6e6e73; margin-bottom: 28px; }
  h1 { font-size: 84px; line-height: 1.12; letter-spacing: -.02em; font-weight: 700; }
  h1.small { font-size: 68px; }
  .lead { font-size: 34px; line-height: 1.5; color: #4a4a52; margin-top: 28px; max-width: 980px; }
  .foot { position: absolute; left: 96px; right: 96px; bottom: 52px; font-size: 22px; color: #6e6e73; display: flex; justify-content: space-between; }
  .dot { color: #d70015; font-weight: 700; }
  .card { background: #fff; border: 2px solid #d2d2d7; border-radius: 28px; padding: 34px 40px; box-shadow: 0 18px 50px rgba(0,0,0,.06); }
  .row { display: flex; align-items: center; gap: 22px; font-size: 32px; margin: 18px 0; }
  .k { color: #6e6e73; width: 190px; flex: none; font-size: 26px; }
  .v { font-weight: 600; }
  .two { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 44px; }
  .ok, .no { border-radius: 28px; padding: 34px 34px 30px; font-size: 30px; line-height: 1.45; }
  .ok { background: #e8f6ec; border: 3px solid #7fbf94; }
  .no { background: #fdeceb; border: 3px solid #d98a84; }
  .tag { display: inline-block; font-size: 24px; font-weight: 700; padding: 6px 20px; border-radius: 999px; margin-bottom: 18px; }
  .ok .tag { background: #14602f; color: #fff; }
  .no .tag { background: #8f1d1d; color: #fff; }
  .bars { margin-top: 44px; display: grid; gap: 18px; }
  .bar { display: flex; align-items: center; gap: 26px; font-size: 30px; }
  .pill { width: 230px; text-align: center; font-weight: 700; font-size: 28px; padding: 16px 0; border-radius: 999px; flex: none; }
  .chips { display: flex; gap: 22px; margin-top: 40px; flex-wrap: wrap; }
  .chip { font-size: 30px; font-weight: 700; border: 2px solid #1d1d1f; border-radius: 999px; padding: 14px 34px; }
  .chip small { display: block; font-size: 18px; font-weight: 400; color: #6e6e73; margin-top: 4px; }
  .fine { font-size: 20px; color: #6e6e73; margin-top: 26px; }
`;

const slides = [
  {
    html: `<p class="eyebrow">有备 · 24 秒</p>
      <h1>收到了橙色或红色预警<br>先核对，再行动。</h1>
      <p class="lead">这支短片只用已经核对过的内容。它是草稿示例，不能用于真实紧急情况。</p>
      <div class="foot"><span class="dot">草稿示例 · 未经专业审核</span><span>1 / 6</span></div>`,
    caption: '收到了橙色或红色预警。先核对，再行动。'
  },
  {
    html: `<p class="eyebrow">第一步</p>
      <h1 class="small">先看清是谁发的</h1>
      <div class="card" style="margin-top:44px">
        <div class="row"><span class="k">发布单位</span><span class="v">市气象台</span></div>
        <div class="row"><span class="k">发布时间</span><span class="v">今天 18:40</span></div>
        <div class="row"><span class="k">影响范围</span><span class="v">本市西部</span></div>
      </div>
      <p class="fine">发布单位、时间、范围，缺一不可。</p>
      <div class="foot"><span class="dot">草稿示例 · 未经专业审核</span><span>2 / 6</span></div>`,
    caption: '第一步，看清发布单位、发布时间和影响范围。'
  },
  {
    html: `<p class="eyebrow">第二步</p>
      <h1 class="small">到官方渠道核对</h1>
      <div class="two">
        <div class="ok"><span class="tag">算数</span><br>气象台站、属地政府、应急管理部门发布的信息。</div>
        <div class="no"><span class="tag">不算数</span><br>没有发布单位和时间的截图、转发的消息。</div>
      </div>
      <div class="foot"><span class="dot">草稿示例 · 未经专业审核</span><span>3 / 6</span></div>`,
    caption: '第二步，到官方渠道核对。没有发布单位和时间的截图、转发，不算数。'
  },
  {
    html: `<p class="eyebrow">第三步</p>
      <h1 class="small">橙色是严重，红色是特别严重</h1>
      <div class="bars">
        <div class="bar"><span class="pill" style="background:#d70015;color:#fff">红色 Ⅰ级</span>特别严重，最高级别</div>
        <div class="bar"><span class="pill" style="background:#e8730c;color:#1d1d1f">橙色 Ⅱ级</span>严重</div>
        <div class="bar"><span class="pill" style="background:#f0c419;color:#1d1d1f">黄色 Ⅲ级</span>较重</div>
        <div class="bar"><span class="pill" style="background:#1e6fd9;color:#fff">蓝色 Ⅳ级</span>一般</div>
      </div>
      <div class="foot"><span class="dot">草稿示例 · 未经专业审核</span><span>4 / 6</span></div>`,
    caption: '橙色是严重，红色是特别严重，红色最高。'
  },
  {
    html: `<p class="eyebrow">第四步</p>
      <h1 class="small" style="font-size:60px">不要外出，不要进入地下空间</h1>
      <p class="lead" style="font-size:30px">地下车库、地下商场、隧道、低洼地带，都不要去。政府发了停课、停业、转移的指令，就照做。</p>
      <div class="chips">
        <div class="chip">110<small>有人被困</small></div>
        <div class="chip">120<small>有人受伤</small></div>
        <div class="chip">12345<small>不紧急的事</small></div>
      </div>
      <p class="fine">* 第一条行动有面向政府和单位的原文依据，面向个人的写法需专业审阅。</p>
      <div class="foot"><span class="dot">草稿示例 · 未经专业审核</span><span>5 / 6</span></div>`,
    caption: '不要外出，不要进入地下车库、地下商场、隧道和低洼地带。有人受伤打 120，有人被困打 110，不紧急的事打 12345。'
  },
  {
    html: `<p class="eyebrow">记住这一句</p>
      <h1 class="small">本站不发布预警，<br>也不保证任何路线或地点的安全。</h1>
      <p class="lead">以发布这条预警的气象台站、属地政府和应急管理部门的发布为准。</p>
      <p class="fine">依据：L-01 第六十三、六十四条；W-02；E-02。完整依据见网站的“依据与证据台账”。</p>
      <div class="foot"><span class="dot">草稿示例 · 未经专业审核</span><span>6 / 6</span></div>`,
    caption: '本站不发布预警，也不保证任何路线或地点的安全。草稿示例，未经专业审核。'
  }
];

const page_html = (body) => `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
for (let i = 0; i < slides.length; i++) {
  await page.setContent(page_html(slides[i].html), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(120);
  await page.screenshot({ path: join(FRAMES, 'slide' + i + '.png') });
  console.log('frame', i);
}
// 封面单独排版：隐藏底部页码，底部留出一条空白，给网页上的播放栏用
const posterHtml = page_html(slides[0].html).replace('</style>', '.foot,.lead{display:none}</style>');
await page.setContent(posterHtml, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: join(OUT, 'warning-poster.jpg'), type: 'jpeg', quality: 82 });
await browser.close();

// 每张画面 4 秒，轻微推近，首尾淡入淡出到页面底色
const BG = '0xF5F5F7';
for (let i = 0; i < slides.length; i++) {
  const cmd = `ffmpeg -y -loglevel error -loop 1 -i "${join(FRAMES, 'slide' + i + '.png')}" -t 4 -vf "scale=1280:720,zoompan=z='min(zoom+0.0005,1.05)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=96:s=1280x720:fps=24,fade=t=in:st=0:d=0.4:color=${BG},fade=t=out:st=3.6:d=0.4:color=${BG},format=yuv420p" -c:v libx264 -crf 28 -preset slow -movflags +faststart "${join(FRAMES, 'clip' + i + '.mp4')}"`;
  execSync(cmd, { stdio: 'inherit' });
}
const list = join(FRAMES, 'list.txt');
writeFileSync(list, slides.map((_, i) => `file 'clip${i}.mp4'`).join('\n'));
execSync(`ffmpeg -y -loglevel error -f concat -safe 0 -i "${list}" -c copy -movflags +faststart "${join(OUT, 'warning-explainer.mp4')}"`, { stdio: 'inherit' });

// 字幕：与画面上的文字一致；视频无声，字幕也供读屏和放大使用
const t = (s) => '00:' + String(s).padStart(2, '0') + '.000';
const vtt = ['WEBVTT', ''];
slides.forEach((s, i) => {
  vtt.push(`${t(i * 4)} --> ${t((i + 1) * 4)}`, s.caption, '');
});
writeFileSync(join(OUT, 'warning-explainer.zh-CN.vtt'), vtt.join('\n'));

if (existsSync(join(FRAMES, 'clip0.mp4'))) {
  // 中间文件保留在 tools/media/frames（已在 .gitignore），只清掉拼接清单
  rmSync(list, { force: true });
}
const size = execSync(`du -h "${join(OUT, 'warning-explainer.mp4')}"`).toString().trim();
console.log('video:', size);
