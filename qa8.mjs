// 品質檢查 v32：在同一個 evaluate 內輪詢，避免跨呼叫狀態問題
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'domcontentloaded', timeout: 60000 });
  const result = await page.evaluate(() => new Promise(resolve => {
    const t0 = Date.now();
    (function poll() {
      const w = window.walkers;
      if (Array.isArray(w) && w.length > 0 && w[0] && w[0].group) {
        // 把第一個小人放上樂樂島踏板
        const pad = window.quizPads && window.quizPads['joy'];
        if (!pad) return resolve({ fail: 'no quizPads' });
        if (window.__setSelected) window.__setSelected(w[0]);
        w[0].group.position.x = pad.x;
        w[0].group.position.z = pad.z;
        setTimeout(() => resolve({
          quiz: window.quiz ? window.quiz.theme : 'none',
          padKeys: Object.keys(window.quizPads || {}),
          padMeshes: window.quizPadMeshes ? window.quizPadMeshes.length : 'undef'
        }), 800);
      } else if (Date.now() - t0 > 90000) {
        resolve({ fail: 'timeout', walkersT: typeof window.walkers });
      } else setTimeout(poll, 500);
    })();
  }));
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-quiz.png' });
  return { result, errors };
}
