import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { serve } from './serve.mjs';
const require = createRequire(import.meta.url);
let pw;
try {
  pw = require('playwright');
} catch {
  pw = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright');
}
/** ?test 모드 페이지를 연다. 콘솔 에러는 errors에 쌓인다 */
export async function open({ w = 960, h = 540, q = 'medium', query = 'test', touch = false, scale = 1 } = {}) {
  const { server, port } = await serve(0);
  const browser = await pw.chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    hasTouch: touch,
    isMobile: touch,
    deviceScaleFactor: scale,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(240000);
  const errors = [];
  page.on('console', (m) => {
    if (
      m.type() === 'error' ||
      (m.type() === 'warning' && /THREE|shader|GL_INVALID/i.test(m.text()) && !/GPU stall|ReadPixels/.test(m.text()))
    )
      errors.push(m.text().slice(0, 900));
  });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + (e.stack ?? e).toString().slice(0, 900)));
  await page.goto(`http://localhost:${port}/?${query}&q=${q}`);
  if (/(^|&)test/.test(query))
    await page
      .waitForFunction(() => document.documentElement.dataset.ready === '1', null, { timeout: 60000 })
      .catch(() => {
        throw new Error('부팅 실패\n' + errors.join('\n'));
      });
  return {
    page,
    errors,
    port,
    close: async () => {
      await browser.close();
      server.close();
    },
  };
}
