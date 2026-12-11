/* Exports proof.html#st / #cd as 1200 x 1200 PNGs for the ChatGPT business listing.
 * Run from the repo root: node docs/chatgpt-listing/render.cjs */
const path = require("path"); const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  for (const [k, out] of [["st", "proof-smiletutor"], ["cd", "proof-cryptodesk"]]) {
    const p = await b.newPage({ viewport: { width: 600, height: 600 }, deviceScaleFactor: 2 });
    p.on("pageerror", e => console.log("ERR", e.message));
    await p.goto("file://" + path.join(__dirname, "proof.html") + "#" + k);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(250);
    await p.screenshot({ path: path.join(__dirname, out + ".png") }); await p.close();
  }
  await b.close(); console.log("done");
})();
