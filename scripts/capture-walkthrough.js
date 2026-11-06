/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evaluates this file as a callback expression. */
// Run after capture-input.js and `video-start`. All room changes use visible UI
// controls; the gesture segment uses only the original MediaPipe webcam path.
async page => {
  const started=Date.now();
  const until=async second => {const wait=second*1000-(Date.now()-started);if(wait>0)await page.waitForTimeout(wait);};
  await until(3);
  await page.getByRole('button',{name:'Open entry door'}).click();
  await until(7);
  await page.screenshot({path:'public/evidence/door-open.png',scale:'css'});
  await page.getByRole('button',{name:'B · Mobility'}).click();
  await until(12);
  await page.screenshot({path:'public/evidence/layout-b.png',scale:'css'});
  await page.evaluate(()=>window.__habitatCapture.video.play());
  await page.waitForFunction(()=>document.querySelector('.hand-preview [role="status"]')?.textContent?.startsWith('Holding'),{},{timeout:12000});
  await page.waitForTimeout(900);
  await page.screenshot({path:'public/evidence/furniture-gesture.png',scale:'css'});
  await until(24);
  await page.getByRole('checkbox',{name:'Show mobility targets'}).check();
  await until(29);
  await page.screenshot({path:'public/evidence/mobility-overlay.png',scale:'css'});
  await until(44);
}
