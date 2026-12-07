// 品質檢查 v31：walkers 存在但為什麼 walkers[0] undefined？
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'domcontentloaded', timeout: 60000 });
  try {
    await page.waitForFunction(() => Array.isArray(window.walkers) && window.walkers.length > 0, { timeout: 90000 });
  } catch (e) { return { fail: 'not ready', errors }; }
  return await page.evaluate(() => ({
    len: window.walkers.length,
    firstType: typeof window.walkers[0],
    firstKeys: window.walkers[0] ? Object.keys(window.walkers[0]) : null,
    groupType: window.walkers[0] ? typeof window.walkers[0].group : 'n/a'
  }));
}
