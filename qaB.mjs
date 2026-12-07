// 品質檢查 v35：頁面載入後，輪詢等 setup 就緒並測試踏板觸發
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 120000 });
  const result = await page.evaluate(() => new Promise(resolve => {
    const t0 = Date.now();
    (function poll() {
      const w = window.walkers;
      if (Array.isArray(w) && w.length > 0 && w[0] && w[0].group) {
        const pad = window.quizPads && window.quizPads['joy'];
        if (!pad) return resolve({ fail: 'no quizPads', keys: Object.keys(window.quizPads || {}) });
        if (window.__setSelected) window.__setSelected(w[0]);
        w[0].group.position.x = pad.x;
        w[0].group.position.z = pad.z;
        setTimeout(() => resolve({
          quiz: window.quiz ? window.quiz.theme : 'none',
          padKeys: Object.keys(window.quizPads || {}),
          padMeshes: window.quizPadMeshes ? window.quizPadMeshes.length : 'undef'
        }), 800);
      } else if (Date.now() - t0 > 60000) {
        resolve({ fail: 'timeout', walkersT: typeof window.walkers, setupT: typeof window.setup });
      } else setTimeout(poll, 400);
    })();
  }));
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-quiz.png' });
  return { result, errors };
}
