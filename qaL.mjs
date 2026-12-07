// 品質檢查 v45：頁面上 3 個 canvas 但 setup 是 undefined？
// 這表示：p5 有執行（有 canvas），但 window.setup 是 undefined
// 因為 ES module 裡的 window.setup = setup 必須在 setup 定義「之後」才會賦值
// 而這份檔案末尾的 window.xxx 掛載程式碼可能沒執行到（在 module 頂層）
// 來看 module 是否有語法錯誤：搜尋有沒有 pageerror
// 無 pageerror 但 window.setup undefined → window.xxx 掛載區塊沒被執行
// 最可能：那段程式碼被放在某個「函式內部」而非 module 頂層！
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  await page.waitForTimeout(8000);
  // 直接讀 server 送來的 sketch.js 原始碼，找 window.setup 那行
  const src = await page.evaluate(() => fetch('/sketch.js').then(r => r.text()));
  const idx = src.indexOf('window.setup');
  return { hasSetup: idx >= 0, around: src.slice(Math.max(0, idx - 200), idx + 300), errors };
}
