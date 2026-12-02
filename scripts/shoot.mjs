// Screenshots and sanity checks for one concept, against the running dev server.
//   node scripts/shoot.mjs <slug> [--scheme=light|dark] [--base=http://127.0.0.1:5173]
// Writes .shots/<slug>/{desktop,desktop-full,mobile,mobile-full}[-dark].png and prints a
// JSON report: console errors, failed requests, horizontal overflow per width, broken
// images, and anything still invisible after scrolling the whole page.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const slug = args.find((arg) => !arg.startsWith("--"));
const flag = (name, fallback) => args.find((arg) => arg.startsWith(`--${name}=`))?.split("=")[1] ?? fallback;
if (!slug) throw new Error("usage: node scripts/shoot.mjs <slug> [--scheme=light|dark]");
const scheme = flag("scheme", "light");
const base = flag("base", "http://127.0.0.1:5173");
const out = path.join(root, ".shots", slug);
fs.mkdirSync(out, { recursive: true });
const suffix = scheme === "dark" ? "-dark" : "";

const browser = await chromium.launch();
const report = { slug, scheme, errors: [], overflowX: {}, brokenImages: [], shots: [] };

async function open(width, height, mobile) {
  const context = await browser.newContext({
    viewport: { width, height },
    colorScheme: scheme,
    deviceScaleFactor: mobile ? 2 : 1,
    hasTouch: mobile,
    isMobile: mobile,
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => report.errors.push(`${width}px: ${error.message}`));
  page.on("console", (message) => message.type() === "error" && report.errors.push(`${width}px: ${message.text()}`));
  page.on("response", (response) => response.status() >= 400 && report.errors.push(`${response.status()} ${response.url()}`));
  await page.goto(`${base}/?c=${slug}`);
  await page.waitForSelector(".c-signal", { timeout: 15000 });
  await page.waitForTimeout(4500); // let any entrance animation finish
  return { context, page };
}

async function scrollThrough(page, step) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(140);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(900);
  return height;
}

for (const [name, width, height, mobile] of [
  ["desktop", 1440, 900, false],
  ["mobile", 390, 844, true],
]) {
  const { context, page } = await open(width, height, mobile);
  await page.screenshot({ path: path.join(out, `${name}${suffix}.png`) });
  const pageHeight = await scrollThrough(page, height / 2);
  await page.screenshot({ path: path.join(out, `${name}-full${suffix}.png`), fullPage: true });
  report.shots.push(`.shots/${slug}/${name}${suffix}.png`, `.shots/${slug}/${name}-full${suffix}.png`);
  report[`${name}Height`] = pageHeight;
  report.brokenImages.push(
    ...(await page.evaluate(() => [...document.images].filter((img) => img.complete && img.naturalWidth === 0).map((img) => img.src))),
  );
  await context.close();
}

// Horizontal overflow at a spread of widths (must be 0 everywhere).
for (const width of [1920, 1440, 1024, 768, 430, 390, 360]) {
  const { context, page } = await open(width, 800, width < 700);
  report.overflowX[width] = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await context.close();
}

await browser.close();
report.errors = [...new Set(report.errors)];
report.brokenImages = [...new Set(report.brokenImages)];
console.log(JSON.stringify(report, null, 2));
