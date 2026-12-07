// 品質檢查 v30（精簡）：只驗證樂樂島踏板觸發
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'domcontentloaded', timeout: 60000 });
  try {
    await page.waitForFunction(() => Array.isArray(window.walkers) && window.walkers.length > 0, { timeout: 90000 });
  } catch (e) { return { fail: 'not ready', errors }; }
  await page.evaluate(() => {
    const w = window.walkers[0];
    window.__setSelected(w);
    const pad = window.quizPads['joy'];
    w.group.position.x = pad.x;
    w.group.position.z = pad.z;
  });
  await page.waitForTimeout(1000);
  const quiz = await page.evaluate(() => window.quiz ? window.quiz.theme : 'none');
  return { quiz, errors };
}
