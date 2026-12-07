// 品質檢查 v49：模組有跑、3D 畫布在、WebGL OK；404 是誰？
export default async function run(page, ui) {
  const urls = [];
  page.on('response', r => { if (r.status() >= 400) urls.push(r.status() + ' ' + r.url()); });
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  await page.waitForTimeout(5000);
  // 等 setup 掛到 window（若 setup 已跑，module 末尾的 window.xxx 也已執行）
  const result = await page.evaluate(() => new Promise(resolve => {
    const t0 = Date.now();
    (function poll() {
      const w = window.walkers;
      if (Array.isArray(w) && w.length > 0 && w[0] && w[0].group) {
        const pad = window.quizPads['joy'];
        window.__setSelected(w[0]);
        w[0].group.position.x = pad.x;
        w[0].group.position.z = pad.z;
        setTimeout(() => resolve({ quiz: window.quiz ? window.quiz.theme : 'none' }), 800);
      } else if (Date.now() - t0 > 80000) {
        resolve({ fail: 'timeout', setupT: typeof window.setup, threeCanvas: !!document.querySelector('#three-container canvas') });
      } else setTimeout(poll, 500);
    })();
  }));
  return { result, notFound: urls };
}
