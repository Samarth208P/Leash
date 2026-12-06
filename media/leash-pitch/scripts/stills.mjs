import { bundle } from "@remotion/bundler";
import {
  selectComposition,
  renderStill,
  openBrowser,
} from "@remotion/renderer";
const url = await bundle({ entryPoint: "src/index.ts" });
const browser = await openBrowser("chrome");
const composition = await selectComposition({
  serveUrl: url,
  id: "LeashPitch",
  puppeteerInstance: browser,
});
for (const second of [1, 5, 8, 14, 21, 26, 31, 34, 39, 45, 48, 50, 54, 58]) {
  await renderStill({
    composition,
    serveUrl: url,
    output: `out/frame-${second}.png`,
    frame: second * 60,
    scale: 0.5,
    puppeteerInstance: browser,
  });
  console.log(`Frame ${second}s`);
}
await browser.close({ silent: true });
