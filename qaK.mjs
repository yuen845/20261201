// 品質檢查 v44：setup 到底有沒有跑？看 #three-container 裡有沒有 3D 畫布
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  await page.waitForTimeout(8000);
  return await page.evaluate(() => ({
    threeCanvas: !!document.querySelector('#three-container canvas'),
    allCanvas: document.querySelectorAll('canvas').length,
    setup: typeof window.setup,
    walkers: typeof window.walkers,
    quizPads: typeof window.quizPads
  }));
}
