// 品質檢查 v28：那個 404 是哪個檔案？
export default async function run(page, ui) {
  const bad = [];
  page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await page.goto('http://localhost:8765', { waitUntil: 'networkidle', timeout: 90000 }).catch(() => { });
  await page.waitForTimeout(5000);
  return { bad };
}
