// Renders the favicon PNGs and the 1200×630 share image from the running preview
// server (`pnpm build && pnpm preview`), so they use the site's own fonts and abstract forms.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = (name) => path.join(root, "public/open-graph", name);
const origin = process.env.ORIGIN ?? "http://127.0.0.1:5181";
const favicon = fs.readFileSync(path.join(root, "public/favicon.svg"), "utf8");

const browser = await chromium.launch();

for (const [name, size, pad] of [
  ["icon.png", 96, 0],
  ["icon-192.png", 192, 0.12],
  ["icon-512.png", 512, 0.12],
  ["apple-icon.png", 180, 0.14],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  const bg = pad ? "#f6f8fc" : "transparent";
  await page.setContent(
    `<body style="margin:0;display:grid;place-items:center;width:${size}px;height:${size}px;background:${bg}">` +
      `<div style="width:${size * (1 - pad * 2)}px;height:${size * (1 - pad * 2)}px">${favicon.replace("<svg ", '<svg width="100%" height="100%" ')}</div></body>`,
  );
  await page.screenshot({ path: out(name), omitBackground: !pad });
  await page.close();
}

const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: "light" });
await page.goto(`${origin}/`);
await page.waitForTimeout(4500);
await page.evaluate(() => {
  const forms = [...document.querySelectorAll(".form svg")].map((svg) => svg.outerHTML);
  // The signature, as the hero draws it: one outline in a box measured from the baseline.
  const drawn = document.querySelector(".hello-script svg");
  const [boxX, boxY, boxWidth, boxHeight] = drawn.getAttribute("viewBox").split(" ").map(Number);
  const em = 0.18; // px per unit: the signature's size on the card
  const sign = {
    width: boxWidth * em,
    svg: `<svg viewBox="${drawn.getAttribute("viewBox")}" style="position:absolute;left:${boxX * em}px;top:${boxY * em}px;width:${boxWidth * em}px;height:${boxHeight * em}px;fill:#14161c"><path fill-rule="evenodd" d="${drawn.querySelector(".hello-ink").getAttribute("d")}"/></svg>`,
  };
  // The forms take their colours from variables on the site's root; carry them over.
  const tokens = getComputedStyle(document.querySelector(".c-signal"));
  const formVars = ["a", "b", "c"]
    .flatMap((tone) => ["deep", "mid", "light"].map((step) => `--form-${tone}-${step}`))
    .map((name) => `${name}:${tokens.getPropertyValue(name).trim()}`)
    .join(";");
  const spots = [
    [-60, -70, 300, 6, 0.95],
    [930, 380, 340, 10, 0.95],
    [1010, -40, 170, 2.5, 1],
    [820, 60, 70, 0, 1],
    [30, 520, 84, 1.5, 1],
    [1110, 230, 46, 0, 1],
    [610, 520, 58, 0, 1],
    [300, 40, 34, 0.5, 1],
    [720, 300, 26, 1, 0.9],
  ];
  document.documentElement.className = "js light";
  document.body.innerHTML = `
    <div style="${formVars};position:fixed;inset:0;overflow:hidden;background:
      radial-gradient(rgb(40 48 72 / .16) 1.2px, transparent 1.6px) 0 0 / 28px 28px,
      radial-gradient(70% 90% at 0% 0%, #dde8ff 0%, transparent 60%),
      radial-gradient(60% 80% at 100% 100%, #e4dcff 0%, transparent 60%), #f6f7fb">
      ${spots
        .map(
          ([x, y, s, blur, o], i) =>
            `<div style="position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px;filter:blur(${blur}px);opacity:${o};transform:rotate(${i * 37}deg)">${forms[i % forms.length].replace("<svg ", '<svg width="100%" height="100%" ')}</div>`,
        )
        .join("")}
      <div style="position:absolute;left:150px;top:170px;font-family:Inter, sans-serif;color:#14161c">
        <div style="display:flex;align-items:baseline;gap:22px;font-size:60px;font-weight:500;letter-spacing:-0.02em">
          <span style="font-size:62px">👋</span><span>Hi, I'm</span>
          <span style="display:inline-block;width:${sign.width * 0.86}px;height:0;position:relative">${sign.svg}</span>
        </div>
        <div style="margin-top:78px;font-size:30px;line-height:1.4;color:#4a5160;max-width:760px">
          Leading AI at <span style="font-family:'Geist Mono', monospace;font-weight:600;color:#0a8f4a;background:rgb(10 143 74 / .09);box-shadow:inset 0 0 0 1px rgb(10 143 74 / .28);border-radius:6px;padding:0 .35em">Zealot</span>. Previously co-founder &amp; CEO of Speck (YC W24, acquired 2026).
        </div>
        <div style="margin-top:28px;font-size:22px;color:#9198a6;font-family:'Geist Mono', monospace">raghav.sh · San Francisco</div>
      </div>
    </div>`;
});
await page.waitForTimeout(400);
await page.screenshot({ path: out("og.png") });
await browser.close();
console.log("wrote favicon PNGs and og.png");
