// 品質檢查 v39：等等！canvas 有 3 個卻 setup undefined？確認 module 狀態
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  await page.waitForTimeout(30000);
  const probe = await page.evaluate(() => ({
    setup: typeof window.setup,
    p5Alive: typeof window.p5,
    sketchLoaded: performance.getEntriesByType('resource').filter(r => r.name.includes('sketch')).map(r => r.name + ' dur=' + Math.round(r.duration) + ' size=' + (r.transferSize || 'cache')),
    threeLoaded: performance.getEntriesByType('resource').filter(r => r.name.includes('three')).map(r => r.name + ' dur=' + Math.round(r.duration) + ' size=' + (r.transferSize || 'cache'))
  }));
  return { probe, errors };
}
