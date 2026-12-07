// 品質檢查 v41：load 後每 10 秒探測一次，共 60 秒，看模組何時執行完
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errors.push('CONSOLE: ' + m.text()); });
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  const timeline = [];
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(10000);
    timeline.push(await page.evaluate(() => (typeof window.setup) + '/' + (typeof window.walkers) + '/c=' + document.querySelectorAll('canvas').length));
  }
  return { timeline, errors };
}
