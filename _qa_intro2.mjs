// 檢查開頭畫面狀態
export default async function run(page, ui) {
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 120000 });
  const r = await page.waitForFunction(() =>
  ({
    introOn: typeof window.introOn === 'function' ? window.introOn() : 'undef',
    canvases: document.querySelectorAll('canvas').length
  }),
    { timeout: 90000 }).catch(e => null);
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-intro.png' });
  return { state: r ? r.jsonValue ? 'fn' : 'ok' : 'timeout', errors };
}
