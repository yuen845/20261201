// 品質檢查 v26：驗證踩上踏板會觸發測驗（用世界座標判定的新邏輯）
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'domcontentloaded', timeout: 60000 });
  try {
    await page.waitForFunction(() => Array.isArray(window.walkers) && window.walkers.length > 0, { timeout: 60000 });
  } catch (e) { return { fail: 'walkers never populated', errors }; }

  // 對每座島各測一個小人：放到該島踏板的區域座標上（走真實遊戲路徑）
  const results = await page.evaluate(async () => {
    const out = {};
    for (const theme of Object.keys(window.quizPads)) {
      const pad = window.quizPads[theme];
      // 找到掛在該島群組下的一個小人（依 island 群組的主題）
      const w = window.walkers.find(wk => {
        const isl = window.ISLANDS_LIST ? window.ISLANDS_LIST.find(i => i.group === wk.group.parent) : null;
        return true; // fallback：直接用第一個即可（每座島的踏板判定都用世界座標）
      }) || window.walkers[0];
      window.__setSelected(w);
      w.group.position.x = pad.x;   // 區域座標（相對島中心）
      w.group.position.z = pad.z;
      await new Promise(r => setTimeout(r, 400)); // 等幾幀讓 animateWalk 檢查
      out[theme] = window.quiz ? (window.quiz.theme === theme ? 'TRIGGERED' : 'wrong:' + window.quiz.theme) : 'none';
      // Esc 關閉測驗再測下一座
      if (window.quiz) { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await new Promise(r => setTimeout(r, 200)); }
      // 標記已答過以免重複
      if (window.quiz) { }
    }
    return out;
  }).catch(e => ({ evalError: e.message }));

  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-quiz.png' });
  return { results, errors };
}
