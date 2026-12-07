// 品質檢查 v46：這份送出的 sketch.js 有沒有除錯掛載區塊（window.walkers）
export default async function run(page, ui) {
  await page.goto('http://localhost:8765', { waitUntil: 'domcontentloaded', timeout: 150000 });
  const src = await page.evaluate(() => fetch('/sketch.js').then(r => r.text()));
  return {
    hasDebugBlock: src.includes('window.walkers = walkers'),
    hasMakeQuizPad: src.includes('function makeQuizPad'),
    hasWorldPos: src.includes('getWorldPosition'),
    tail: src.slice(-400)
  };
}
