// 品質檢查 v34：列印 404 的 URL
export default async function run(page, ui) {
  const bad = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 120000 }).catch(e => bad.push('goto:' + e.message));
  await page.waitForTimeout(8000);
  return { bad };
}
