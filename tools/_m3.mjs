import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const [w, h, sel, name] of [[375, 812, '#watch', 'video-375'], [1280, 900, '#watch', 'video-1280'], [375, 812, '#contact figure.figure', 'prepare-375']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale: 'zh-CN' });
  const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:8917/' + (sel.includes('prepare') ? 'prepare.html' : 'scenario-warning.html'));
  await page.locator(sel).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'research/test/media-' + name + '.png' });
  const nav = await page.evaluate(() => { const s = document.querySelector('.site'); return { h: Math.round(s.getBoundingClientRect().height), rows: Math.round(s.getBoundingClientRect().height / 44) }; });
  console.log(name, JSON.stringify(nav));
  await ctx.close();
}
await browser.close();
