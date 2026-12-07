// 品質檢查 v42：不要過濾 404，看完整 URL；並停用快取重載
export default async function run(page, ui) {
  const all = [];
  page.on('response', r => all.push(r.status() + ' ' + r.url()));
  await page.goto('http://localhost:8765?nocache=' + Date.now(), { waitUntil: 'load', timeout: 150000 });
  await page.waitForTimeout(3000);
  return { all };
}
