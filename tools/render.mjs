// Rendert HTML-Entwürfe nach PDF und PNG.
// Nutzung: node tools/render.mjs design/cv-a.html [...]
// Ohne Argumente werden alle .html in design/ gerendert.
//
// Der PNG-Schritt ist Arbeitsmittel (Layout ansehen), der PDF-Schritt ist das
// echte Ausgabeformat. Beide entstehen aus derselben Seite.

import { chromium } from "playwright";
import { readdir, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "design", "out");

const A4 = { width: 794, height: 1123 }; // 210x297mm bei 96dpi

async function targets() {
  const args = process.argv.slice(2);
  if (args.length) return args.map((a) => path.resolve(root, a));
  const dir = path.join(root, "design");
  const files = await readdir(dir);
  return files.filter((f) => f.endsWith(".html")).map((f) => path.join(dir, f));
}

const files = await targets();
if (!files.length) {
  console.error("Keine HTML-Dateien gefunden.");
  process.exit(1);
}
if (!existsSync(outDir)) await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();

for (const file of files) {
  const name = path.basename(file, ".html");
  const page = await browser.newPage({ viewport: A4, deviceScaleFactor: 2 });
  await page.goto(pathToFileURL(file).href, { waitUntil: "networkidle" });
  await page.emulateMedia({ media: "print" });
  // Ohne dieses Warten druckt Chromium unter Umständen mit der Ersatzschrift:
  // der Umbruch stimmt dann nicht und die mitgelieferte Schrift fehlt im PDF.
  await page.evaluate(() => document.fonts.ready);

  const pdfPath = path.join(outDir, `${name}.pdf`);
  await page.pdf({
    path: pdfPath,
    format: "A4",
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  });

  // Eine PNG pro Seite, damit sich das Ergebnis ansehen lässt.
  const pageCount = await page.evaluate(() => {
    const sheets = document.querySelectorAll(".sheet");
    return sheets.length || 1;
  });
  for (let i = 0; i < pageCount; i++) {
    const clip = { x: 0, y: i * A4.height, ...A4 };
    await page.screenshot({
      path: path.join(outDir, `${name}-${i + 1}.png`),
      clip,
      fullPage: true,
    });
  }

  console.log(`${name}: ${pageCount} Seite(n) -> ${path.relative(root, pdfPath)}`);
  await page.close();
}

await browser.close();
