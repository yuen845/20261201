// 品質檢查 v40：p5 是 undefined？直接檢查 p5.min.js 的回應狀態
export default async function run(page, ui) {
  const all = [];
  page.on('response', r => all.push(r.status() + ' ' + r.url()));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  await page.waitForTimeout(5000);
  return { all: all.filter(u => !u.includes('favicon')) };
}
