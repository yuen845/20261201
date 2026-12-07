// 品質檢查 v48：檢查 WebGL 是否可用（headless 下可能被停用）
export default async function run(page, ui) {
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 150000 });
  await page.waitForTimeout(10000);
  const webgl = await page.evaluate(() => {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  });
  const canvas3D = await page.evaluate(() => !!document.querySelector('#three-container canvas'));
  return { webgl, canvas3D, errors };
}
