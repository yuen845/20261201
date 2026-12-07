// 品質檢查 v36：找出那個 404 的完整 URL（用 response 事件）
export default async function run(page, ui) {
  const bad = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  return { bad };
}
