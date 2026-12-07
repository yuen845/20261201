// 品質檢查 v47：module 已含新程式碼。頁面要 30 秒才 load，輪詢 90 秒內等 walkers
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  const result = await page.evaluate(() => new Promise(resolve => {
    const t0 = Date.now();
    (function poll() {
      const w = window.walkers;
      if (Array.isArray(w) && w.length > 0 && w[0] && w[0].group) {
        const pad = window.quizPads && window.quizPads['joy'];
        if (!pad) return resolve({ fail: 'no quizPads', keys: Object.keys(window.quizPads || {}) });
        window.__setSelected(w[0]);
        w[0].group.position.x = pad.x;
        w[0].group.position.z = pad.z;
        setTimeout(() => resolve({
          quiz: window.quiz ? window.quiz.theme : 'none',
          padMeshes: window.quizPadMeshes ? window.quizPadMeshes.length : 'undef',
          waited: Date.now() - t0
        }), 800);
      } else if (Date.now() - t0 > 90000) {
        resolve({ fail: 'timeout', setupT: typeof window.setup, walkersT: typeof window.walkers, canvas3D: !!document.querySelector('#three-container canvas') });
      } else setTimeout(poll, 500);
    })();
  }));
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-quiz.png' });
  return { result, errors };
}
