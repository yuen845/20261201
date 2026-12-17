// 開頭畫面檢查：截圖 + 檢查 introOn 狀態
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  const result = await page.evaluate(() => new Promise(resolve => {
    const t0 = Date.now();
    (function poll() {
      if (typeof window.introOn === 'function' || (window.setup && document.querySelectorAll('canvas').length >= 1)) {
        setTimeout(() => resolve({
          introOn: typeof window.introOn === 'function' ? window.introOn() : 'undef',
          setup: typeof window.setup,
          canvases: document.querySelectorAll('canvas').length,
          waited: Date.now() - t0
        }), 2000);
      } else if (Date.now() - t0 > 60000) {
        resolve({ fail: 'timeout', setup: typeof window.setup, canvases: document.querySelectorAll('canvas').length });
      } else setTimeout(poll, 500);
    })();
  }));
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-intro.png' });
  return { result, errors };
}
