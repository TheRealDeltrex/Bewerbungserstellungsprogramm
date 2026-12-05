// Prüft die Textebene eines erzeugten PDFs — die harte Anforderung des Projekts.
// Nutzung: node tools/verify-text.mjs design/out/cv-a.pdf [--dump]
//
// Geprüft wird:
//   1. Ist das PDF unverschlüsselt?
//   2. Lässt sich Text extrahieren (nicht: Bild ohne Textebene)?
//   3. Enthält der extrahierte Text Ersatz- oder Privatbereichszeichen?
//   4. Enthält jede Seite überhaupt Text?
//   5. Sind alle verwendeten Schriften eingebettet?
//
// Punkt 5 ist der Grund, warum Schriften mitgeliefert werden: eine nicht
// eingebettete Schrift wird beim Empfänger ersetzt — anderes Schriftbild,
// anderer Umbruch, im schlimmsten Fall fehlende Zeichen.
//
// Umlaute, Gedankenstriche, Mittelpunkte und das Euro-Zeichen sind ausdrücklich
// in Ordnung — geprüft wird nur auf U+FFFD und den Privatbereich U+E000–U+F8FF,
// die beide auf defekte Schrifteinbettung hindeuten.
//
// Die Lesereihenfolge (--dump) muss man ansehen: sie ist das, was ein
// Vorsortier-System aus dem Dokument macht.

import { execFileSync } from "node:child_process";
import path from "node:path";

const args = process.argv.slice(2);
const dump = args.includes("--dump");
const target = args.find((a) => !a.startsWith("--"));

if (!target) {
  console.error("Nutzung: node tools/verify-text.mjs <pfad.pdf> [--dump]");
  process.exit(1);
}

const script = `
import sys, pymupdf, json
d = pymupdf.open(sys.argv[1])
# get_fonts liefert je Schrift (xref, ext, typ, basefont, name, encoding, ...).
# Die Länge des Tupels ist versionsabhängig, deshalb über den Index lesen.
# ext == "n/a" heißt: nicht eingebettet, nur referenziert.
schriften = {}
for p in d:
    for eintrag in p.get_fonts(full=True):
        schriften[eintrag[3]] = eintrag[1]
print(json.dumps({
    "encrypted": d.is_encrypted,
    "permissions": d.permissions,
    "page_count": d.page_count,
    "pages": [p.get_text() for p in d],
    "fonts": schriften,
}, ensure_ascii=False))
`;

// PYTHONIOENCODING ist unter Windows Pflicht: sonst schreibt Python nach cp1252
// und jeder Umlaut kommt hier als U+FFFD an — ein Fehler im Messgerät, nicht im PDF.
const raw = execFileSync("python", ["-c", script, path.resolve(target)], {
  encoding: "utf8",
  maxBuffer: 32 * 1024 * 1024,
  env: { ...process.env, PYTHONIOENCODING: "utf-8" },
});
const info = JSON.parse(raw);
const all = info.pages.join("\n");

const problems = [];
if (info.encrypted) problems.push("PDF ist verschlüsselt.");
if (all.trim().length < 50) problems.push("Kaum extrahierbarer Text — fehlt die Textebene?");

const BAD = new RegExp("[\uFFFD\uE000-\uF8FF]", "g");
const junk = all.match(BAD);
if (junk) {
  const kinds = [...new Set(junk)].map(
    (c) => "U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0"),
  );
  problems.push(`${junk.length} defekte Zeichen im Text: ${kinds.join(", ")}`);
}

info.pages.forEach((t, i) => {
  if (t.trim().length === 0) problems.push(`Seite ${i + 1} enthält keinen Text.`);
});

const schriften = Object.entries(info.fonts ?? {});
const nichtEingebettet = schriften.filter(([, ext]) => !ext || ext === "n/a");
if (schriften.length === 0) {
  problems.push("Keine Schrift im Dokument gefunden.");
} else if (nichtEingebettet.length) {
  problems.push(
    `Nicht eingebettete Schrift(en): ${nichtEingebettet.map(([n]) => n).join(", ")}`,
  );
}

console.log(
  `${path.basename(target)}  —  Seiten: ${info.page_count}` +
    `  Verschlüsselt: ${info.encrypted}  Rechtemaske: ${info.permissions}`,
);
console.log(`Extrahierte Zeichen: ${all.trim().length}`);
console.log(
  `Schriften: ${
    schriften.map(([name, ext]) => `${name} (${ext === "n/a" ? "NICHT eingebettet" : ext})`)
      .join(", ") || "keine"
  }`,
);

if (dump) {
  info.pages.forEach((t, i) => {
    console.log(`\n----- Lesereihenfolge Seite ${i + 1} -----`);
    console.log(
      t
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .join("\n"),
    );
  });
}

if (problems.length) {
  console.error("\nPROBLEME:");
  for (const p of problems) console.error("  - " + p);
  process.exit(1);
}
console.log("Textebene in Ordnung.");
