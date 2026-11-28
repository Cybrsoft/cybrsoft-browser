// Rasterise SVG files to PNG with headless Chromium (Playwright).
// usage: node render.cjs <jobs.json>   jobs: [{svg, png, w, h}]
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const j of jobs) {
    await p.setViewportSize({ width: j.w, height: j.h });
    const svg = fs.readFileSync(j.svg, 'utf8');
    await p.setContent(`<html><body style="margin:0;background:transparent">
      <img src="data:image/svg+xml,${encodeURIComponent(svg)}" style="display:block;width:${j.w}px;height:${j.h}px"></body></html>`);
    await p.screenshot({ path: j.png, omitBackground: true, clip: { x: 0, y: 0, width: j.w, height: j.h } });
  }
  await b.close();
})();
