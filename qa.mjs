// 品質檢查 v23：等模組載完後，檢查踏板與觸發測驗
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'domcontentloaded', timeout: 60000 });
  try {
    await page.waitForFunction(() => Array.isArray(window.walkers) && window.walkers.length > 0, { timeout: 60000 });
  } catch (e) { return { fail: 'walkers never populated', errors }; }
  const state = await page.evaluate(() => ({
    padCount: Array.isArray(window.quizPadMeshes) ? window.quizPadMeshes.length : (typeof window.quizPadMeshes),
    padKeys: Object.keys(window.quizPads || {}),
    walkers: Array.isArray(window.walkers) ? window.walkers.length : 'not-array'
  }));
  // 把第一個小人放到樂樂島的踏板區域座標上
  await page.evaluate(() => {
    if (!window.walkers || !window.walkers[0]) return;
    const w = window.walkers[0];
    window.__setSelected(w);
    const pad = window.quizPads['joy'];
    w.group.position.x = pad.x;
    w.group.position.z = pad.z;
  });
  await page.waitForTimeout(1500);
  const quiz = await page.evaluate(() => window.quiz === null || window.quiz === undefined ? 'none' : JSON.stringify(window.quiz).slice(0, 120));
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-quiz.png' });
  return { state, quiz, errors };
}
// （v23 之前的檢查函式）
