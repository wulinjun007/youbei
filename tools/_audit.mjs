import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const pages = ['index.html', 'emergency.html', 'scenario-warning.html', 'scenario-outage.html', 'scenario-scam.html', 'learn.html', 'prepare.html', 'resources.html', 'channels.html'];
for (const vp of [{ width: 375, height: 812, tag: '手机' }, { width: 1280, height: 900, tag: '桌面' }]) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, locale: 'zh-CN', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  for (const name of pages) {
    await page.goto('http://127.0.0.1:8917/' + name);
    const m = await page.evaluate(() => {
      const main = document.querySelector('main');
      const text = (main.innerText || '').replace(/\s+/g, '');
      const firstH2 = main.querySelector('h2');
      const links = Array.from(main.querySelectorAll('a[href]'));
      const small = links.filter((a) => { const r = a.getBoundingClientRect(); return r.width > 0 && (r.height < 24 || r.width < 24); }).length;
      const toc = !!document.querySelector('nav[aria-label*="本页"], .toc');
      const topLink = Array.from(document.querySelectorAll('a')).some((a) => a.getAttribute('href') === '#main' || a.textContent.includes('返回顶部'));
      return {
        chars: text.length, height: Math.round(document.documentElement.scrollHeight),
        screens: +(document.documentElement.scrollHeight / window.innerHeight).toFixed(1),
        h2Top: firstH2 ? Math.round(firstH2.getBoundingClientRect().top + scrollY) : null,
        links: links.length, smallLinks: small, toc, topLink,
      };
    });
    console.log(vp.tag, name.padEnd(24), JSON.stringify(m));
  }
  await ctx.close();
}
await browser.close();
