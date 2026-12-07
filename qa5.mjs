// 品質檢查 v29：等 setup 真正跑完（最長 90 秒）再驗證觸發
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'domcontentloaded', timeout: 60000 });
  try {
    await page.waitForFunction(() => typeof window.setup === 'function' && Array.isArray(window.walkers) && window.walkers.length > 0, { timeout: 90000 });
  } catch (e) { return { fail: 'not ready in 90s', errors }; }

  // 對每座島：把該島的其中一個小人放到該島踏板的區域座標上
  const results = await page.evaluate(() => new Promise(async resolve => {
    const out = {};
    for (const theme of ['joy', 'sad', 'anger', 'fear', 'disgust']) {
      const pad = window.quizPads[theme];
      if (!pad) { out[theme] = 'no-pad'; continue; }
      // 用第一個還沒被測過的小人（各島的踏板判定已改用世界座標，任一小人皆可）
      const w = window.walkers[Math.floor(Math.random() * window.walkers.length)];
      window.__setSelected(w);
      w.group.position.x = pad.x;
      w.group.position.z = pad.z;
      await new Promise(r => setTimeout(r, 500));
      out[theme] = window.quiz ? (window.quiz.theme === theme ? 'TRIGGERED' : 'wrong:' + window.quiz.theme) : 'none';
      // 按模擬 Esc 關閉
      if (window.quiz) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        await new Promise(r => setTimeout(r, 200));
      }
      if (window.quiz) { window.quiz = null; }
    }
    resolve(out);
  }));
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-quiz.png' });
  return { results, errors };
}
