// 驗證：模擬高 DPI（deviceScaleFactor 1.5），開頭畫面持續 10 秒不爆大、不消失
export default async function run(page, ui) {
  await page.goto('http://localhost:8765', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 60; i++) {                      // 輪詢等模組載完
    if (await page.evaluate(() => typeof window.introOn === 'function').catch(() => false)) break;
    await page.waitForTimeout(1000);
  }
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-intro.png' });
  await page.waitForTimeout(4000);                       // 再等 4 秒（共約 6 秒）
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-intro-later.png' });
  await page.waitForTimeout(4000);                       // 再等 4 秒（共約 10 秒）
  const stillIntro = await page.evaluate(() => window.introOn());
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-intro-final.png' });
  const size = await page.evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
  await page.mouse.click(size.w / 2, size.h * 0.72);     // 點進入按鈕
  await page.waitForTimeout(1800);
  const after = await page.evaluate(() => window.introOn());
  await page.screenshot({ path: 'C:/Users/USER/Desktop/20261201/shot-after-enter.png' });
  return { staysIntroAfter10s: stillIntro, enterWorks: after === false };
}
