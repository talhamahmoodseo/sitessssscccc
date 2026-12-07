/* Exports slides.html as 1600 x 1200 PNGs (Upwork portfolio, 4:3).
 * Run from the repo root: node docs/upwork-portfolio/render.cjs */
const path = require("path"); const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  for (const k of ["cryptodesk", "capcut"]) for (const n of [1, 2, 3, 4]) {
    const p = await b.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 2 });
    await p.goto("file://" + path.join(__dirname, "slides.html") + `#${k}-${n}`);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(__dirname, `${k}-${n}.png`) }); await p.close();
  }
  await b.close(); console.log("done");
})();
