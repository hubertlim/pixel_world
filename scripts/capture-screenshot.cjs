const { chromium } = require("playwright");

const outputPath = process.argv[2] ?? "docs/media/pixel-world-live.png";
const targetUrl = process.argv[3] ?? "http://host.docker.internal:5173";

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });

  await page.goto(targetUrl, { waitUntil: "networkidle" });
  await page.click("[data-action=scenario]");
  await page.waitForTimeout(3500);
  await page.screenshot({ path: outputPath, fullPage: false });
  await browser.close();
})();
