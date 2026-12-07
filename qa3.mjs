// 品質檢查 v27：先確認全域變數是否真的掛上（模組裡的 window.xxx）
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(12000);
  const probe = await page.evaluate(() => ({
    walkers: typeof window.walkers,
    quizPads: typeof window.quizPads,
    padMeshes: typeof window.quizPadMeshes,
    setSelected: typeof window.__setSelected,
    setup: typeof window.setup,
    quiz: typeof window.quiz
  }));
  return { probe, errors };
}
