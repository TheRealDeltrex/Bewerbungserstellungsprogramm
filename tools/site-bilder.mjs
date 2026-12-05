// Erzeugt die Seitenbilder für die Landing Page (site/bilder/) aus den Entwürfen
// in design/. Die Fotoplätze sind in den Entwürfen leer; für die Landing Page
// wird dort eine neutrale Silhouette eingesetzt, damit die Seiten nicht kahl
// wirken. Es wird kein echtes Foto verwendet.
//
// Nutzung: node tools/site-bilder.mjs

import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "site", "bilder");
await mkdir(outDir, { recursive: true });

const A4 = { width: 794, height: 1123 };

const silhouette = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#dfe5ec"/><stop offset="1" stop-color="#c3ccd6"/>
    </linearGradient>
  </defs>
  <rect width="300" height="400" fill="url(#g)"/>
  <circle cx="150" cy="150" r="62" fill="#8d9aa8"/>
  <path d="M30 400 C 40 290, 95 245, 150 245 C 205 245, 260 290, 270 400 Z" fill="#8d9aa8"/>
</svg>`;

const seiten = [
  { datei: "cover.html", name: "deckblatt", foto: ".cover-foto" },
  { datei: "letter.html", name: "anschreiben" },
  { datei: "cv-a.html", name: "lebenslauf" },
  { datei: "closing.html", name: "abschluss", foto: ".abschluss-foto" },
];

const browser = await chromium.launch();
for (const s of seiten) {
  const page = await browser.newPage({ viewport: A4, deviceScaleFactor: 1.25 });
  await page.goto(pathToFileURL(path.join(root, "design", s.datei)).href, {
    waitUntil: "networkidle",
  });
  await page.emulateMedia({ media: "print" });
  if (s.foto) {
    await page.evaluate(
      ([sel, svg]) => {
        const el = document.querySelector(sel);
        if (el) el.innerHTML = svg;
      },
      [s.foto, silhouette],
    );
  }
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: path.join(outDir, `${s.name}.jpg`),
    type: "jpeg",
    quality: 82,
    clip: { x: 0, y: 0, ...A4 },
  });
  console.log(`${s.name}.jpg`);
  await page.close();
}
await browser.close();
