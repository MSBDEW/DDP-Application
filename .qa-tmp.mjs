import { chromium, devices } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs=[]; const ctx = await b.newContext({ ...devices['Galaxy S9+'] }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:4173/?local'); await p.locator('form input').nth(0).fill('nok'); await p.locator('form input').nth(1).fill('1234');
await p.getByRole('button', { name: /เข้าเมือง/ }).click(); await p.waitForTimeout(5000);
await p.screenshot({ path: 'shots/v141-city.png' });
await p.locator('.hq-btn').click({force:true}); await p.waitForTimeout(3500);
await p.screenshot({ path: 'shots/v141-hq.png' });
console.log('ERR', JSON.stringify(errs)); await b.close();
