// 品質檢查 v37：追蹤所有資源請求，找出 404 的是誰
export default async function run(page, ui) {
  const all = [];
  page.on('response', r => all.push(r.status() + ' ' + r.url()));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  await page.waitForTimeout(2000);
  return { all: all.filter(u => !u.includes('favicon')) };
}
