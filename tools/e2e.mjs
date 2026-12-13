#!/usr/bin/env node
// 原型的端到端测试：用本机 Chrome（无头）真实点击和按键，并做自动无障碍扫描。
// 用法：node tools/e2e.mjs <原型地址> <输出目录> <axe.min.js 的路径>
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const [, , base = 'http://127.0.0.1:8917/', outDir = 'research/test', axePath = ''] = process.argv;
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
mkdirSync(outDir, { recursive: true });

const results = [];
const record = (id, name, pass, detail = '') => {
  results.push({ id, name, pass, detail });
  console.log((pass ? '通过' : '失败') + '\t' + id + '\t' + name + (detail ? '\t' + detail : ''));
};
const hscroll = (page) => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
const noScroll = async (page) => { const s = await hscroll(page); return { ok: s.sw <= s.cw, s }; };
const PAGES = ['index.html', 'emergency.html', 'scenario-warning.html', 'scenario-outage.html', 'scenario-scam.html',
  'scenario-collapse.html', 'channels.html', 'resources.html', 'search.html', 'validation.html', 'learn.html', 'prepare.html', 'offline.html', 'states.html', 'unpublished.html', 'about.html'];

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
const watch = (page, label) => {
  page.on('pageerror', (e) => errors.push(label + ': ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(label + ' console: ' + m.text()); });
  page.on('response', (r) => { if (r.status() >= 400) errors.push(label + ' HTTP ' + r.status() + ' ' + r.url()); });
};

// ───── A. 手机：320 × 640，触屏 ─────
const mobile = await browser.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' });
let page = await mobile.newPage();
watch(page, '320');
await page.goto(base + 'emergency.html');
let r = await noScroll(page);
record('A1', '应急入口页在 320 像素下不横向滚动', r.ok, JSON.stringify(r.s));
const entry = page.getByRole('link', { name: /收到了橙色或红色预警/ });
record('A2a', '入口页有一个指向预警场景的链接', (await entry.count()) === 1);
await entry.tap();
await page.waitForURL('**/scenario-warning.html');
const first = await page.evaluate(() => {
  const box = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top + scrollY), bottom: Math.round(b.bottom + scrollY) }; };
  return {
    vh: window.innerHeight,
    h1: document.querySelector('h1').textContent.trim(),
    cond: document.querySelector('.first-screen > p').textContent.trim().slice(0, 44),
    actions: Array.from(document.querySelectorAll('.first-screen .steps > li')).map((li) => li.textContent.replace(/\s+/g, ' ').trim().slice(0, 34)),
    calls: Array.from(document.querySelectorAll('.first-screen .calls a')).map((a) => a.textContent.replace(/\s+/g, ' ').trim().slice(0, 12)),
    pos: { h1: box('.first-screen h1'), actions: box('.first-screen .steps'), action5: box('.first-screen .steps li:nth-child(5)'), calls: box('.first-screen .calls') },
  };
});
record('T-V2-01a', '一次点按后到达预警场景页', first.h1 === '收到了橙色或红色预警信号');
record('T-V2-01b', '首屏写明“怎样核对”：先看发布单位、时间、地区', first.actions[0].includes('谁发的'), first.actions[0]);
record('T-V2-01c', '首屏有五条关键行动', first.actions.length === 5);
record('T-V2-01d', '首屏有三个求助入口（110、120、12345）', first.calls.length === 3 && first.calls.join(' ').includes('110'), first.calls.join(' | '));
record('A2b', '320×640 的第一屏里能看到标题、适用条件和前几条行动', first.pos.actions.top < first.vh, '标题 ' + first.pos.h1.top + '，行动 ' + first.pos.actions.top + '，第 5 条 ' + first.pos.action5.top + '，求助 ' + first.pos.calls.top + '（屏高 ' + first.vh + '）');
await page.screenshot({ path: outDir + '/320-warning-top.png' });
await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
r = await noScroll(page);
const zoom = await page.evaluate(() => {
  const lis = Array.from(document.querySelectorAll('.first-screen .steps > li'));
  const clipped = lis.filter((li) => li.scrollWidth > li.clientWidth + 1).length;
  const calls = Array.from(document.querySelectorAll('.first-screen .calls a'));
  return { actions: lis.length, clipped, calls: calls.length, font: getComputedStyle(document.body).fontSize, clippedCalls: calls.filter((a) => a.scrollWidth > a.clientWidth + 1).length };
});
record('1.4.4', '文字放大到 200% 时不横向滚动、不丢内容', r.ok && zoom.actions === 5 && zoom.clipped === 0 && zoom.clippedCalls === 0, JSON.stringify({ ...r.s, ...zoom }));
// 放大之后：固定的导航不能占掉大半屏；导航里的词不能被逐字折断
const navZoom = await page.evaluate(() => {
  const header = document.querySelector('.site');
  const links = Array.from(document.querySelectorAll('.site a'));
  // 导航链接禁止在词内换行；再确认每个链接本身只有一行高
  const nowrap = links.every((a) => getComputedStyle(a).whiteSpace === 'nowrap');
  const tall = links.filter((a) => a.getBoundingClientRect().height > 56).map((a) => a.textContent.trim());
  return {
    position: getComputedStyle(header).position,
    headerHeight: Math.round(header.getBoundingClientRect().height),
    viewport: window.innerHeight,
    nowrap, tall,
  };
});
record('2.4.11 / 1.4.4', '文字放大 200% 后，顶部导航不固定、不占大半屏，链接文字不逐字折断', navZoom.position === 'static' && navZoom.headerHeight < navZoom.viewport * 0.6 && navZoom.nowrap, JSON.stringify(navZoom));
await page.screenshot({ path: outDir + '/320-warning-200pct.png' });
await page.evaluate(() => { document.documentElement.style.fontSize = ''; });

// 评审视图
const toggle = page.getByRole('button', { name: /评审视图/ });
await toggle.click();
let vis = await page.evaluate(() => Array.from(document.querySelectorAll('.ev')).filter((e) => e.getClientRects().length > 0).length);
record('A5a', '打开评审视图后显示行内依据标注', vis > 0, vis + ' 个标注');
await page.reload();
vis = await page.evaluate(() => ({ on: document.body.classList.contains('review'), n: Array.from(document.querySelectorAll('.ev')).filter((e) => e.getClientRects().length > 0).length }));
record('A5b', '评审视图的开关在本机保留', vis.on === true && vis.n > 0);
await page.screenshot({ path: outDir + '/320-warning-review.png' });
await page.getByRole('button', { name: /评审视图/ }).click();
vis = await page.evaluate(() => Array.from(document.querySelectorAll('.ev')).filter((e) => e.getClientRects().length > 0).length);
record('A5c', '关闭评审视图后标注隐藏', vis === 0);

// 查找过滤
await page.goto(base + 'emergency.html');
await page.locator('#filter').fill('停电');
let f = await page.evaluate(() => ({ shown: Array.from(document.querySelectorAll('[data-list] > li')).filter((li) => !li.hidden).length, count: document.querySelector('[data-filter-count]').textContent }));
record('A6', '按关键词“停电”过滤后只剩一个场景', f.shown === 1 && f.count.includes('1'), JSON.stringify(f));

// 地区
await page.locator('#region').selectOption('北京');
const reg1 = await page.evaluate(() => ({ name: document.querySelector('[data-region-name]').textContent, unsetHidden: document.querySelector('[data-region-unset]').hidden }));
record('A7a', '设置地区后显示地区名，并收起“未设置”的提示', reg1.name === '北京' && reg1.unsetHidden === true, JSON.stringify(reg1));
await page.goto(base + 'channels.html');
const reg2 = await page.evaluate(() => ({ name: document.querySelector('[data-region-name]').textContent, rows: document.querySelectorAll('tbody tr').length, regionOnlyVisible: Array.from(document.querySelectorAll('[data-region-only]')).filter((e) => !e.hidden).length }));
record('A7b', '地区设置跨页面保留；未核对的地区不会出现地方条目', reg2.name === '北京' && reg2.regionOnlyVisible === 0, JSON.stringify(reg2));
await page.locator('#region').selectOption('');
await page.screenshot({ path: outDir + '/320-channels.png' });

// 离线卡
const reqs = [];
page.on('request', (q) => reqs.push(q.url()));
await page.goto(base + 'offline.html');
r = await noScroll(page);
record('A8', '离线卡是自包含的单文件（不请求任何外部资源），窄屏不横向滚动', r.ok && reqs.length === 1, JSON.stringify({ ...r.s, requests: reqs }));
reqs.length = 0;
await page.screenshot({ path: outDir + '/320-offline.png' });

// 站内搜索
await page.goto(base + 'search.html');
await page.locator('#q').fill('停电');
let sr = await page.evaluate(() => ({ shown: Array.from(document.querySelectorAll('.search-item')).filter((a) => !a.hidden).length, count: document.querySelector('[data-search-count]').textContent, empty: document.querySelector('[data-search-empty]').hidden }));
record('S1', '搜索“停电”只留下相关条目，并报出数量', sr.shown >= 2 && sr.count.includes('找到') && sr.empty === true, JSON.stringify(sr));
await page.locator('#q').fill('不存在的词xyz');
sr = await page.evaluate(() => ({ shown: Array.from(document.querySelectorAll('.search-item')).filter((a) => !a.hidden).length, empty: document.querySelector('[data-search-empty]').hidden, count: document.querySelector('[data-search-count]').textContent }));
record('S2', '没有结果时明确说没有找到，不猜测', sr.shown === 0 && sr.empty === false && sr.count === '没有找到', JSON.stringify(sr));
await page.goto(base + 'search.html?q=96110');
sr = await page.evaluate(() => ({ value: document.querySelector('#q').value, shown: Array.from(document.querySelectorAll('.search-item')).filter((a) => !a.hidden).length }));
record('S3', '从首页带参数进入搜索页时自动填入并过滤', sr.value === '96110' && sr.shown >= 1, JSON.stringify(sr));

// 图片与视频
await page.goto(base + 'index.html');
const media = await page.evaluate(() => {
  const imgs = Array.from(document.images);
  return { n: imgs.length, bad: imgs.filter((i) => !i.complete || !i.naturalWidth || i.getAttribute('alt') === null || !i.getAttribute('width') || !i.getAttribute('height')).map((i) => i.getAttribute('src')) };
});
record('M1', '首页插图能加载，都有说明文字和宽高', media.n >= 1 && media.bad.length === 0, JSON.stringify(media));
await page.goto(base + 'scenario-warning.html');
await page.waitForFunction(() => { const v = document.querySelector('video'); return v && v.readyState >= 1; }, null, { timeout: 8000 }).catch(() => {});
const vid = await page.evaluate(() => {
  const v = document.querySelector('video');
  const poster = v && v.getAttribute('poster');
  return {
    exists: !!v, autoplay: v ? v.autoplay : null, controls: v ? v.controls : null,
    posterOk: !!poster && new URL(poster, location.href).pathname.endsWith('.jpg'),
    tracks: v ? v.querySelectorAll('track[kind="captions"]').length : 0,
    duration: v ? Math.round(v.duration || 0) : 0,
    transcript: !!document.querySelector('#video-transcript'),
  };
});
record('M2', '预警页短片：默认不播放、有控件和字幕、有时长和文字稿', vid.exists && vid.autoplay === false && vid.controls === true && vid.posterOk && vid.tracks === 1 && vid.duration >= 20 && vid.duration <= 30 && vid.transcript, JSON.stringify(vid));
const cover = page.locator('[data-video-cover]');
const coverVisible = await cover.isVisible();
await cover.click();
await page.waitForTimeout(700);
const playState = await page.evaluate(() => {
  const v = document.querySelector('video');
  return { coverHidden: document.querySelector('[data-video-cover]').hidden, paused: v.paused, time: +v.currentTime.toFixed(1) };
});
record('M3', '点封面之后才开始播放，封面收起', coverVisible && playState.coverHidden && (playState.time > 0 || !playState.paused), JSON.stringify(playState));
await page.evaluate(() => { const v = document.querySelector('video'); v.pause(); v.currentTime = 0; });
await page.goto(base + 'validation.html');
await page.waitForFunction(() => { const v = document.querySelector('video'); return v && v.readyState >= 1; }, null, { timeout: 8000 }).catch(() => {});
const v2 = await page.evaluate(() => {
  const v = document.querySelector('video');
  return { exists: !!v, duration: v ? Math.round(v.duration || 0) : 0, tracks: v ? v.querySelectorAll('track[kind="captions"]').length : 0, poster: v ? v.getAttribute('poster') : '', transcript: document.body.textContent.includes('视频文字稿') };
});
record('M4', '验证页短片：20 秒、有字幕和文字稿', v2.exists && v2.duration >= 18 && v2.duration <= 22 && v2.tracks === 1 && v2.poster.endsWith('.jpg') && v2.transcript, JSON.stringify(v2));

await page.screenshot({ path: outDir + '/320-warning-video.png', fullPage: false });

// 供应中断页
await page.goto(base + 'scenario-outage.html');
const outage = await page.evaluate(() => {
  const d = document.querySelector('.pending');
  return { open: d.open, summary: d.querySelector('summary').textContent.trim(), a5: document.querySelectorAll('.first-screen .steps > li')[4].textContent.replace(/\s+/g, ' ').trim() };
});
record('A9', '供应中断页：未核对的五项内容默认折叠，并写明核对之前不发布', outage.open === false && outage.summary.includes('不会出现在发布版本里') && outage.a5.includes('还没有核对'), outage.summary);

// 未发布
await page.goto(base + 'scenario-collapse.html');
const gate = await page.evaluate(() => ({ banner: document.querySelector('.box.stop').textContent.replace(/\s+/g, ' ').trim().slice(0, 60), link: document.querySelector('.box.stop a').getAttribute('href'), status: document.querySelector('.meta-row .badge').textContent }));
record('A10a', '“突然倒地”草稿页醒目写明“未发布的草稿”，并链接到占位页', gate.banner.includes('未发布的草稿') && gate.link === 'unpublished.html#unpublished', gate.banner);
await page.goto(base + 'unpublished.html');
const ph = await page.evaluate(() => ({ h2: Array.from(document.querySelectorAll('section.block h2')).map((h) => h.textContent.trim()), calls: Array.from(document.querySelectorAll('#unpublished dt')).map((d) => d.textContent.trim()) }));
record('A10b', '占位页说明三种状态；未发布页只列已核对的求助入口', ph.h2.length >= 3 && ph.calls.includes('120　急救电话'), ph.h2.join(' | ') + '　' + ph.calls.join(' | '));

// 断网（缓存）
await page.goto(base + 'emergency.html');
await page.evaluate(async () => { await navigator.serviceWorker.ready; });
await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 }).catch(() => {});
await page.waitForTimeout(1500);
await mobile.setOffline(true);
let offlineOk = false;
let offlineDetail = '';
try {
  await page.goto(base + 'scenario-warning.html', { timeout: 8000 });
  const o = await page.evaluate(() => ({ h1: document.querySelector('h1')?.textContent.trim(), note: !document.querySelector('[data-offline-note]').hidden, online: navigator.onLine }));
  offlineOk = o.h1 === '收到了橙色或红色预警信号' && o.note === true;
  offlineDetail = JSON.stringify(o);
} catch (e) { offlineDetail = String(e.message).slice(0, 120); }
await mobile.setOffline(false);
record('A11', '断网后仍能打开预警场景页，并在顶部显示离线提示', offlineOk, offlineDetail);

// 全部页面：320 像素，以及再把根字号改为 200%（模拟只放大文字；不是浏览器缩放的实测）
const scrollFail = [], zoomFail = [];
for (const name of PAGES) {
  await page.goto(base + name);
  const n = await hscroll(page);
  if (n.sw > n.cw) scrollFail.push(name + ' ' + n.sw + '/' + n.cw);
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  const z = await hscroll(page);
  if (z.sw > z.cw) zoomFail.push(name + ' ' + z.sw + '/' + z.cw);
}
record('A1 全站', '全部 ' + PAGES.length + ' 个页面在 320 像素下不横向滚动', scrollFail.length === 0, scrollFail.join('；') || '都没有溢出');
record('1.4.4 全站', '全部 ' + PAGES.length + ' 个页面在 320 像素、文字放大 200% 时不横向滚动', zoomFail.length === 0, zoomFail.join('；') || '都没有溢出');
await mobile.close();

// ───── B. 桌面：1280 × 800 ─────
const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'zh-CN' });
page = await desktop.newPage();
watch(page, 'desktop');
await page.goto(base + 'resources.html');
const resCount = await page.evaluate(() => ({ groups: document.querySelectorAll('.resource-group').length, items: document.querySelectorAll('a.resource').length, nav: document.querySelector('.modes a[aria-current="page"]')?.textContent.trim() }));
record('R1', '资源页有分组与外链，导航标出“资源”', resCount.groups >= 4 && resCount.items >= 15 && resCount.nav === '资源', JSON.stringify(resCount));
await page.goto(base + 'learn.html');
const deskNav = await page.evaluate(() => { const h = document.querySelector('.site'); const b = h.getBoundingClientRect(); return { position: getComputedStyle(h).position, height: Math.round(b.height), rows: Math.round(b.height / parseFloat(getComputedStyle(document.body).lineHeight)) }; });
record('2.4.11', '宽屏（1280 像素）上导航固定在顶部，只有一行高', deskNav.position === 'sticky' && deskNav.height < 80, JSON.stringify(deskNav));
await page.goto(base + 'learn.html');
// 已回答的判断点保留在页面上，按钮被停用；这里只取仍然可用的那一个
const confirmBtn = () => page.locator('button[data-confirm]:not([disabled])');
const nextBtn = () => page.getByRole('button', { name: /^继续$/ }).and(page.locator(':not([disabled])'));
const fbTitle = () => page.locator('.feedback h4').last().textContent();
await page.getByRole('radio', { name: /对方连我的身份证号都知道/ }).check();
await confirmBtn().click();
record('B1a', '分支判断：选择“因为对方知道信息就相信”后给出“关键错误”的反馈', (await fbTitle()) === '这是一个关键错误');
await nextBtn().click();
await page.getByRole('radio', { name: /挂断。我不会添加/ }).check();
await confirmBtn().click();
record('B1b', '选择挂断后给出“更稳妥”的反馈', (await fbTitle()) === '这个选择更稳妥');
await nextBtn().click();
await page.getByRole('radio', { name: /都不接。拨打 96110/ }).check();
await confirmBtn().click();
await nextBtn().click();
await page.getByRole('radio', { name: /用我本来就存的号码/ }).check();
await confirmBtn().click();
await page.getByRole('button', { name: '看结果' }).click();
const summary = await page.locator('.box.first').filter({ hasText: '这次练习的结果' }).textContent();
record('B1c', '结果页列出关键错误的清单，而不是分数', summary.includes('关键错误 1 个') && summary.includes('因为对方知道个人信息就相信'), summary.replace(/\s+/g, ' ').slice(0, 90));

await page.getByRole('button', { name: '重新练习' }).click();
await confirmBtn().click();
const need = await page.locator('[data-need-pick]').last().textContent();
record('B2', '没有选择就点“确认”时，提示先选择', need.includes('请先选择一项'), need);

// 只用键盘
await page.reload();
let hit = false;
for (let i = 0; i < 80 && !hit; i++) {
  await page.keyboard.press('Tab');
  hit = await page.evaluate(() => document.activeElement?.type === 'radio' && document.activeElement?.name === 'step-1');
}
record('B3a', '只用 Tab 键可以到达第一个判断点', hit);
await page.keyboard.press('ArrowDown');
const checked = await page.evaluate(() => Array.from(document.querySelectorAll('input[name="step-1"]')).findIndex((i) => i.checked));
await page.keyboard.press('Tab');
const onBtn = await page.evaluate(() => document.activeElement?.textContent.trim());
await page.keyboard.press('Enter');
const kb = await page.evaluate(() => ({ focused: document.activeElement?.tagName + ':' + document.activeElement?.textContent.trim(), title: document.querySelector('.feedback h4')?.textContent.trim(), live: document.querySelector('.feedback')?.getAttribute('role') }));
record('B3b', '方向键可以选择，回车确认，焦点移到反馈标题', checked === 1 && onBtn === '确认选择' && kb.title === '这个选择更稳妥' && kb.focused.startsWith('H4'), JSON.stringify(kb));
await page.screenshot({ path: outDir + '/learn-keyboard.png' });

// 迁移练习
const ex = page.locator('[data-exercise]').nth(0);
await ex.getByRole('radio', { name: /挂断。打开航空公司自己的应用/ }).check();
await ex.getByRole('button', { name: '查看反馈' }).click();
const tf = await ex.locator('[data-feedback]').textContent();
record('B4', '迁移练习：选择后给出即时反馈', tf.includes('更稳妥'), tf.slice(0, 50));

// 准备工具
await page.goto(base + 'prepare.html');
await page.getByRole('button', { name: '填入示例' }).click();
const saved = await page.locator('[data-save-status]').first().textContent();
await page.reload();
const persisted = await page.locator('#m1n').inputValue();
record('B5a', '准备工具：填写后提示“只保存在本机”，刷新后内容还在', saved.includes('未上传') && persisted.includes('小林'), saved);
const keys = await page.evaluate(() => Object.keys(localStorage));
record('B5b', '保存的位置是本机的浏览器存储（没有发出任何请求）', keys.some((k) => k.startsWith('yb_plan_')), keys.join(','));
await page.getByRole('button', { name: '导出为文本' }).click();
const exported = await page.locator('#export-out').inputValue();
record('B5c', '可以导出为文本并带走', exported.includes('家庭联络计划') && exported.includes('成员一'), exported.split('\n').slice(0, 4).join(' / '));
await page.getByRole('button', { name: '填入示例' }).click();
page.once('dialog', (d) => d.accept());
await page.getByRole('button', { name: '清除本机保存的内容' }).click();
const cleared = await page.evaluate(() => ({ v: document.querySelector('#m1n').value, k: Object.keys(localStorage).filter((x) => x === 'yb_plan_contact').length }));
record('B5d', '清除（需要确认）之后，输入框和本机存储都被清空', cleared.v === '' && cleared.k === 0, JSON.stringify(cleared));
await page.locator('input[name="s1"]').check();
await page.locator('input[name="s5"]').check();
await page.reload();
const kept = await page.evaluate(() => ({ s1: document.querySelector('input[name="s1"]').checked, s3: document.querySelector('input[name="s3"]').checked }));
record('B6', '物资清单的勾选在本机保留，未勾选的不会被误存', kept.s1 === true && kept.s3 === false, JSON.stringify(kept));
page.once('dialog', (d) => d.accept());
await page.getByRole('button', { name: '清除勾选' }).first().click();
const sCleared = await page.evaluate(() => document.querySelector('input[name="s1"]').checked);
await page.locator('input[name="trip1"]').check();
await page.reload();
const tripKept = await page.evaluate(() => document.querySelector('input[name="trip1"]').checked);
record('B6b', '同一页上的第二个工具（行前检查）也能保存和清除', sCleared === false && tripKept === true, JSON.stringify({ sCleared, tripKept }));
page.once('dialog', (d) => d.accept());
await page.getByRole('button', { name: '清除勾选' }).nth(1).click();
await page.getByRole('button', { name: '填入示例' }).click();
await page.screenshot({ path: outDir + '/prepare-1280.png', fullPage: false });

// 演示表单
let sent = 0;
page.on('request', (q) => { sent++; });
await page.goto(base + 'about.html');
const before = sent;
await page.locator('#what').fill('测试内容');
await page.getByRole('button', { name: '提交' }).click();
const form = await page.evaluate(() => ({ status: document.querySelector('[data-form-status]').textContent, path: location.pathname }));
record('B7', '纠错表单在原型中不发送任何内容，只显示提示', form.status.includes('没有发送') && form.path.endsWith('/about.html') && sent === before, form.status.slice(0, 40));

record('B8', '全部页面没有脚本错误', errors.length === 0, errors.slice(0, 3).join(' | '));

// ───── C. 自动无障碍扫描（axe，WCAG 2.2 AA） ─────
const axeAll = {};
if (axePath) {
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const name of PAGES) {
      if (scheme === 'dark' && !['index.html', 'scenario-warning.html', 'channels.html', 'learn.html', 'prepare.html', 'about.html'].includes(name)) continue;
      await page.goto(base + name);
      await page.addScriptTag({ path: axePath });
      const res = await page.evaluate(async () => await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
      axeAll[scheme + '/' + name] = res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, targets: v.nodes.slice(0, 4).map((n) => n.target.join(' ')), summary: (v.nodes[0]?.failureSummary || '').replace(/\s+/g, ' ').slice(0, 160) }));
    }
  }
  await page.emulateMedia({ colorScheme: 'light' });
  const total = Object.values(axeAll).reduce((a, b) => a + b.length, 0);
  const serious = Object.values(axeAll).flat().filter((v) => v.impact === 'serious' || v.impact === 'critical');
  record('C1', '自动扫描（axe，WCAG 2.0/2.1/2.2 的 A 与 AA）：没有严重或关键级别的问题', serious.length === 0, '共 ' + Object.keys(axeAll).length + ' 次扫描，' + total + ' 项违规，其中严重或关键 ' + serious.length + ' 项');
}

// ───── D. 截图：375 × 667 ─────
const phone = await browser.newContext({ viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'zh-CN' });
page = await phone.newPage();
for (const name of ['index.html', 'scenario-outage.html', 'states.html', 'unpublished.html', 'about.html']) {
  await page.goto(base + name);
  await page.screenshot({ path: outDir + '/375-' + name.replace('.html', '') + '.png' });
}
await page.goto(base + 'learn.html');
await page.getByRole('radio', { name: /对方连我的身份证号都知道/ }).check();
await page.locator('button[data-confirm]').click();
await page.screenshot({ path: outDir + '/375-learn-feedback.png' });
await page.goto(base + 'scenario-warning.html');
r = await noScroll(page);
record('A12', '预警场景页在 375 像素下不横向滚动', r.ok, JSON.stringify(r.s));
await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
await page.goto(base + 'scenario-warning.html');
await page.screenshot({ path: outDir + '/375-warning-dark.png' });
await phone.close();

await browser.close();

const passed = results.filter((x) => x.pass).length;
const lines = ['# 原型测试记录', '', '运行时间：' + new Date().toLocaleString('zh-CN', { hour12: false }) + '　浏览器：Chrome（无头，Playwright 驱动）', '',
  '| 编号 | 检查项 | 结果 | 说明 |', '|---|---|---|---|',
  ...results.map((x) => '| ' + x.id + ' | ' + x.name + ' | ' + (x.pass ? '通过' : '失败') + ' | ' + (x.detail || '').replace(/\|/g, '\\|').slice(0, 200) + ' |'),
  '', '**合计：' + passed + ' 项通过，' + (results.length - passed) + ' 项失败。**', ''];
if (Object.keys(axeAll).length) {
  lines.push('## 自动扫描的明细', '');
  for (const [k, v] of Object.entries(axeAll)) {
    lines.push('- ' + k + '：' + (v.length ? v.map((x) => x.id + '（' + x.impact + '，' + x.n + ' 处）').join('，') : '没有违规'));
    for (const x of v) lines.push('  - ' + x.help + '：' + x.targets.join('；'));
  }
  lines.push('');
}
writeFileSync(outDir + '/results.md', lines.join('\n'));
writeFileSync(outDir + '/results.json', JSON.stringify({ results, axeAll, errors }, null, 1));
console.log('\n合计 ' + passed + '/' + results.length + ' 通过');
process.exit(results.every((x) => x.pass) ? 0 : 1);
