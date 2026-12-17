// Erzeugt die Website-Vorschau aus den Entwürfen mit dem fiktiven Beispielprofil.
// Nutzung: node tools/site-bilder.mjs

import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "site", "bilder");
await mkdir(outDir, { recursive: true });

const A4 = { width: 794, height: 1123 };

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
    await page.locator(s.foto + " img").evaluate((bild) => bild.decode());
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
