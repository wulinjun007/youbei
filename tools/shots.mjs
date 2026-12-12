// 截几张版式检查用的图。用法：node tools/shots.mjs <地址> <输出目录>
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8917/';
const out = process.argv[3] || 'research/test';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const shot = async (w, h, name, full) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, locale: 'zh-CN' });
  const page = await ctx.newPage();
  await page.goto(base + name);
  await page.waitForTimeout(300);
  await page.screenshot({ path: out + '/design-' + w + '-' + name.replace('.html', '') + (full ? '-full' : '') + '.png', fullPage: !!full });
  await ctx.close();
};
await shot(375, 812, 'index.html');
await shot(1280, 900, 'index.html', true);
await shot(1280, 900, 'resources.html');
await shot(375, 812, 'resources.html');
await shot(1280, 900, 'scenario-warning.html');
await browser.close();
console.log('done');
