// 品質檢查 v38：等待 60 秒，看模組會不會執行
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  await page.waitForTimeout(60000);
  const probe = await page.evaluate(() => ({
    setup: typeof window.setup,
    walkers: typeof window.walkers,
    quizPads: typeof window.quizPads,
    canvases: document.querySelectorAll('canvas').length
  }));
  return { probe, errors };
}
