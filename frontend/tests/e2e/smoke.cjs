// Browser smoke test: loads every route, records console errors, takes screenshots.
const { chromium } = require('playwright');
const BASE = 'http://localhost:4173';
const routes = ['/', '/patients', '/patients/new', '/patients/1', '/patients/1?tab=timeline', '/patients/1?tab=prescriptions', '/patients/1?tab=billing', '/doctors', '/doctors/3', '/departments', '/departments/2', '/appointments', '/medical-records', '/medical-records/new', '/medical-records/1', '/medical-records/1/edit', '/prescriptions', '/prescriptions/new', '/prescriptions/1', '/prescriptions/1/edit', '/rooms', '/admissions', '/admissions/new', '/admissions/1', '/billing', '/billing/new', '/billing/1', '/billing/1/edit', '/payments', '/settings', '/nope'];
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`[pageerror] ${page.url()} ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${page.url()} ${m.text()}`); });
  for (const r of routes) {
    await page.goto(BASE + r, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const h = await page.locator('h1').first().textContent().catch(() => null);
    const hasMain = await page.locator('main').count();
    console.log(r.padEnd(34), '→', (h || '(no h1)').slice(0, 50));
    if (!h && r !== '/nope') errors.push(`no h1 at ${r}`);
  }
  for (const [name, r] of [['dash', '/'], ['patient', '/patients/1'], ['appts', '/appointments'], ['rooms', '/rooms'], ['bill', '/billing/1'], ['rx', '/prescriptions/1']]) {
    await page.goto(BASE + r, { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
    await page.screenshot({ path: `shots/${name}-light.png`, fullPage: true });
  }
  await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('caresphere:v1:prefs') || '{}'); p.theme = 'dark'; localStorage.setItem('caresphere:v1:prefs', JSON.stringify(p)); });
  for (const [name, r] of [['dash', '/'], ['patient', '/patients/1'], ['appts', '/appointments'], ['billing', '/billing']]) {
    await page.goto(BASE + r, { waitUntil: 'networkidle' }); await page.waitForTimeout(500);
    await page.screenshot({ path: `shots/${name}-dark.png`, fullPage: true });
  }
  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true });
  const mp = await m.newPage(); mp.on('pageerror', (e) => errors.push(`[mobile pageerror] ${e.message}`));
  for (const r of ['/', '/patients', '/appointments', '/billing/1']) {
    await mp.goto(BASE + r, { waitUntil: 'networkidle' }); await mp.waitForTimeout(400);
    const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    console.log('mobile', r, 'horizontal overflow px:', overflow);
    await mp.screenshot({ path: `shots/m${r.replace(/\//g, '_')}.png` });
  }
  console.log('\nERRORS:', errors.length ? '\n' + errors.join('\n') : 'none');
  await browser.close();
})();
