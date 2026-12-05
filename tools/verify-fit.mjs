// Prüft, ob der Inhalt einer Seite in die Seite passt.
// Nutzung: node tools/verify-fit.mjs [design/cv-a.html ...]
// Ohne Argumente werden alle .html in design/ geprüft.
//
// Warum es das gibt: `.sheet` hat feste Höhe und `overflow: hidden`. Läuft eine
// Seite über, verschwindet der Überhang lautlos — im Browser wie im PDF. Eine
// Station kann so komplett fehlen, ohne dass irgendwo ein Fehler erscheint.
//
// Gemessen wird mit derselben Funktion, die auch der Export benutzt
// (`src/messung/seitenfuellung.mjs`) — sonst prüfen Entwurf und Anwendung
// unterschiedliche Dinge.

import { chromium } from "playwright";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { MIN_MM, messeSeitenfuellung } from "../src/messung/seitenfuellung.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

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

const browser = await chromium.launch();
let fehler = 0;

for (const file of files) {
  const name = path.basename(file, ".html");
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
  await page.goto(pathToFileURL(file).href, { waitUntil: "networkidle" });
  // Im Druckmodus messen — das ist die Geometrie, die im PDF landet.
  await page.emulateMedia({ media: "print" });
  // Erst messen, wenn die mitgelieferte Schrift steht: mit der Ersatzschrift
  // fällt der Umbruch anders aus, und die Messung wäre wertlos.
  await page.evaluate(() => document.fonts.ready);

  const sheets = await page.evaluate(messeSeitenfuellung);

  sheets.forEach(({ luftMm, letztes }, i) => {
    const seite = `${name} Seite ${i + 1}`;
    if (luftMm < 0) {
      console.error(`FEHLER  ${seite}: Überlauf um ${(-luftMm).toFixed(1)}mm — „${letztes}" liegt in der Fußzeile oder darunter.`);
      fehler++;
    } else if (luftMm < MIN_MM) {
      console.error(`ZU ENG  ${seite}: nur ${luftMm}mm Luft (mindestens ${MIN_MM}mm) — zuletzt „${letztes}".`);
      fehler++;
    } else {
      console.log(`ok      ${seite}: ${luftMm}mm Luft bis zur Fußzeile.`);
    }
  });

  await page.close();
}

await browser.close();

if (fehler) {
  console.error(`\n${fehler} Seite(n) passen nicht. Inhalt kürzen oder Abstände verkleinern.`);
  process.exit(1);
}
console.log("\nAlle Seiten passen.");
