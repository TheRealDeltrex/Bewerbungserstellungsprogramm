// Export: Chromium druckt genau die Seite, die auch die Vorschau zeigt.
//
// Nach jedem Export laufen beide Prüfungen — Seitenfüllung im Browser (bevor
// gedruckt wird) und Textebene am fertigen PDF. Schlägt eine an, gibt es kein
// PDF, sondern einen Fehler mit Begründung. Ein stillschweigend abgeschnittener
// oder unlesbarer Export ist schlimmer als gar keiner.

import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { chromium } from "playwright";
import { speicher } from "@/data/speicher";
import { dokumentName, initialen } from "@/domain/bewerbung";
import { vollerName } from "@/domain/profile";
import { mappenTeile, ABSCHNITT_TITEL, ALLE_ABSCHNITTE, type Abschnitt } from "@/components/Mappe";
import { MIN_MM, messeSeitenfuellung } from "@/messung/seitenfuellung.mjs";

const ausfuehren = promisify(execFile);

export async function GET(
  anfrage: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const url = new URL(anfrage.url);
  const bewerbung = await speicher.bewerbung(id);
  const wunsch = url.searchParams.get("abschnitte");
  const abschnitte = wunsch === null ? mappenTeile(bewerbung)
    : ALLE_ABSCHNITTE.filter((id) => wunsch.split(",").includes(id));
  if (!abschnitte.length) return Response.json({ fehler: "Keine gültige Auswahl" }, { status: 400 });
  // Die konfigurierte Gesamtmappe trägt auch ohne Deckblatt ihren gewohnten Namen.
  const namensTeile = wunsch === null ? ALLE_ABSCHNITTE : abschnitte;
  const profil = await speicher.profil(bewerbung.profileId);
  const kuerzel = initialen(dokumentName(bewerbung, vollerName(profil)));
  const titel = pdfTitel(namensTeile, kuerzel);
  const datei = `${dateiname(namensTeile, kuerzel, bewerbung.firma)}.pdf`;

  const vorschau = new URL(
    `/mappe/${id}?abschnitte=${abschnitte.join(",")}`,
    url.origin,
  ).toString();

  const ordner = await mkdtemp(path.join(tmpdir(), "bewerbung-"));
  try {
    const pdfPfad = path.join(ordner, datei);

    const browser = await chromium.launch();
    try {
      const seite = await browser.newPage({ viewport: { width: 794, height: 1123 } });
      await seite.goto(vorschau, { waitUntil: "networkidle" });

      // Chromium schreibt den Titel des Dokuments als PDF-Titel. Ohne das stünde
      // dort der Name der Anwendung, und den zeigt jeder PDF-Betrachter im
      // Fenstertitel an — beim Empfänger.
      await seite.evaluate((t) => {
        document.title = t;
      }, titel);

      await seite.emulateMedia({ media: "print" });
      // Erst drucken, wenn die mitgelieferte Schrift geladen ist — sonst landet
      // die Ersatzschrift im PDF und der Umbruch stimmt nicht.
      await seite.evaluate(() => document.fonts.ready);

      // Der Lebenslauf verteilt sich selbst auf feste Blätter (Blattsatz.tsx).
      // Ohne dieses Warten misst und druckt der Export den ungesetzten Stand.
      if (abschnitte.includes("lebenslauf")) {
        await seite.waitForSelector("html[data-blattsatz='fertig']");
      }

      const gemessen = await seite.evaluate(messeSeitenfuellung);
      const zuEng = gemessen.filter((s) => s.luftMm < MIN_MM);
      if (zuEng.length > 0) {
        return Response.json(
          { fehler: "Seiten passen nicht", details: zuEng },
          { status: 422 },
        );
      }

      await seite.pdf({
        path: pdfPfad,
        format: "A4",
        printBackground: true,
        margin: { top: 0, right: 0, bottom: 0, left: 0 },
      });
    } finally {
      await browser.close();
    }

    try {
      await ausfuehren("node", ["tools/verify-text.mjs", pdfPfad], {
        cwd: process.cwd(),
      });
    } catch (fehler) {
      const meldung = fehler instanceof Error ? fehler.message : String(fehler);
      return Response.json(
        { fehler: "Textebenen-Prüfung fehlgeschlagen", details: meldung },
        { status: 500 },
      );
    }

    const inhalt = await readFile(pdfPfad);

    // `attachment` löst den Speicherdialog des Browsers aus — pro Export einer.
    // Zweimal benannt: `filename*` trägt den richtigen Namen, `filename` ist der
    // Rückfall für Browser, die das nicht kennen.
    return new Response(new Uint8Array(inhalt), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition":
          `attachment; filename="${ohneUmlaute(datei)}";` +
          ` filename*=UTF-8''${encodeURIComponent(datei)}`,
      },
    });
  } finally {
    await rm(ordner, { recursive: true, force: true });
  }
}

// Titel und Dateiname sind zwei verschiedene Dinge und werden getrennt
// gebildet. Sie waren einmal dieselbe Zeichenkette; eine Änderung am
// Dateinamen schlug dadurch auf den Titel durch, was so nicht gewollt war.

/**
 * Der Titel im PDF — das, was ein PDF-Betrachter im Fenstertitel zeigt.
 *
 * „Bewerbungsmappe FG", bei einzelnen Abschnitten „Anschreiben FG".
 * **Ohne Firma:** Der Titel begleitet das Dokument, und im Dokument steht die
 * Firma ohnehin auf jeder Seite.
 */
function pdfTitel(abschnitte: string[], kuerzel: string): string {
  const rumpf =
    abschnitte.length === ALLE_ABSCHNITTE.length
      ? "Bewerbungsmappe"
      : abschnitte.map((a) => ABSCHNITT_TITEL[a as Abschnitt]).join(" ");
  return kuerzel ? `${rumpf} ${kuerzel}` : rumpf;
}

/**
 * Der Dateiname: „Bewerbungsmappe AB für Muster GmbH", bei einzelnen Abschnitten
 * „Anschreiben AB für Muster GmbH".
 *
 * **Mit Firma**, anders als der Titel: die Datei landet in einem Ordner neben
 * den Bewerbungen an andere Stellen, und dort muss man sie auseinanderhalten
 * können. Fehlt eine der beiden Angaben, entfällt sie samt ihrer Fuge — nicht
 * „… FG für ".
 *
 * Entschärft wird zum Schluss: Windows verbietet `\ / : * ? " < > |` und mag
 * keine Punkte oder Leerzeichen am Ende. Firmennamen enthalten so etwas
 * durchaus („AC/DC GmbH").
 */
function dateiname(abschnitte: string[], kuerzel: string, firma: string): string {
  const rumpf =
    abschnitte.length === ALLE_ABSCHNITTE.length
      ? "Bewerbungsmappe"
      : abschnitte.map((a) => ABSCHNITT_TITEL[a as Abschnitt]).join(" ");

  const mitKuerzel = kuerzel ? `${rumpf} ${kuerzel}` : rumpf;
  const gefirmt = firma.trim();
  const ganz = gefirmt ? `${mitKuerzel} für ${gefirmt}` : mitKuerzel;

  return ganz
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/, "")
    .trim();
}

/**
 * Der Dateiname in reinem ASCII, für den `filename`-Rückfall.
 *
 * Umlaute werden umschrieben statt ersetzt. „für" steckt in jedem Namen mit
 * Firma; ein stumpfes Ersatzzeichen ergäbe dort immer „f_r".
 */
function ohneUmlaute(datei: string): string {
  const tafel: Record<string, string> = {
    ä: "ae", ö: "oe", ü: "ue", Ä: "Ae", Ö: "Oe", Ü: "Ue", ß: "ss",
  };
  return datei
    .replace(/[äöüÄÖÜß]/g, (zeichen) => tafel[zeichen])
    // Alles Übrige, was nicht ASCII ist, nach Möglichkeit auf seinen
    // Grundbuchstaben zurückführen (é → e); sonst weglassen.
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\x20-\x7E]/g, "");
}
