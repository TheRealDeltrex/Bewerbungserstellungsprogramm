# Bewerbungserstellungsprogramm

Lokal laufendes Programm, das aus gepflegten Profildaten und selbst geschriebenen Texten
eine Bewerbungsmappe als PDF erzeugt (Deckblatt, Anschreiben, Lebenslauf, Abschlussseite).
Gedacht für alle, besonders für Menschen ohne Technikkenntnisse.

Hervorgegangen aus einem persönlichen Werkzeug; alle persönlichen Daten wurden durch ein
erfundenes Beispielprofil ersetzt. **Persönliche Daten gehören nie ins Repository** —
weder in Code, Kommentare, Entwürfe noch Dokumentation.

## Zwei harte Anforderungen

Diese überstimmen jede andere Designentscheidung:

1. **Maschinenlesbarkeit.** Erzeugte PDFs müssen von Vorsortier-Systemen (ATS) und
   KI-Werkzeugen sauber ausgelesen werden können: echte Textebene, korrekte
   Lesereihenfolge, eingebettete Standardschriften, kein Zeichensalat. Kein Text als
   Grafik. Keine Layoutkonstruktion, die die Lesereihenfolge zerreißt.
   → Nach jedem Export wird der Text zurückextrahiert und geprüft (`tools/verify-text.mjs`).
   → Nach jeder Layoutänderung wird zusätzlich die Seitenfüllung gemessen
   (`tools/verify-fit.mjs`). Seiten schneiden Überlauf lautlos ab; fehlender Text ist
   derselbe Schaden wie unlesbarer Text.
2. **Kein Schutz.** Keine Verschlüsselung, keine Rechtebeschränkung, kein Kopierschutz —
   jetzt nicht und später nicht. Das ist der Projektzweck.

## Technik

- TypeScript / Next.js (App Router), React
- Layout in HTML + CSS, `@page`-Regeln für Seitengeometrie
- Fünf Textschriften zur Wahl pro Bewerbung (`src/domain/schriften.ts`): Calibri
  (Standard), Garamond, Times New Roman, IBM Plex Sans, Inter. Jede mit
  gemessenem Größenfaktor, damit der feste Umbruch hält. Immer eingebettet.
  Calibri/Times/Garamond sind gekauft und kommen lokal vom Rechner, mit
  mitgelieferter Ersatzschrift in `design/schriften.css`. Für die Unterschrift
  auf der Abschlussseite vier Schreibschriften zur Wahl (Mr Dafoe, Great Vibes,
  Sacramento, Mrs Saint Delafield) — nur dort, nie im Fließtext
- PDF-Engine: Chromium via Playwright — Vorschau im Browser *ist* das Druckergebnis
- SQLite für Daten, Anwendungsdaten unter `data/`
- Kein DOCX-Export. Das Tool ist die einzige Quelle.

## Wo was liegt

- `design/` — Layout-CSS (`base.css`, `cv.css`, `mappe.css`) und die statischen
  Entwürfe. **Die CSS-Dateien sind die eine Quelle**: die Anwendung importiert
  sie, statt sie zu kopieren.
- `src/` — Anwendung (Domäne, Speicher, Komponenten, Routen)
- `data/` — Anwendungsdaten: `seed/beispiel-profil.json` (erfundene Person, im Repo),
  daraus beim ersten Start `profil.json` (eigene Daten, **nicht** im Repo), hochgeladene
  Bilder in `images/` (nicht im Repo), Bewerbungen in `bewerbungen.sqlite` (SQLite über
  `node:sqlite`, kein Paket nötig)
- `tools/` — Prüf- und Renderwerkzeuge, auch außerhalb der Anwendung nutzbar

## Fachliche Entscheidungen

| Thema | Entscheidung |
|---|---|
| Nutzerkreis | Single-User in der Praxis, Datenmodell trotzdem mandantenfähig (`profile_id`) |
| Betrieb | Lokal, aber deploybar geschrieben: Storage hinter Interface, keine harten Pfade |
| KI | **Nicht im Tool.** Anschreiben entstehen extern, werden eingefügt. Siehe „Seams" |
| Bewerbungs-Tracking | **Nicht im Tool.** Siehe „Seams" |
| Anlagen (Zeugnisse) | Nicht verwaltet — werden manuell an die Mail gehängt |
| Sprachen | Programm und Dokumente auf Deutsch. Das Profil ist einsprachig; `bewerbung.sprache` bleibt als Feld für das Buchführungs-Seam, steuert aber nichts |
| Persistenz | Jede Bewerbung bleibt im Tool gespeichert und wieder aufrufbar. PDF ist Export, nicht Speicherort |
| Export | Sammel-PDF als Normalfall, jede Seite/jeder Abschnitt einzeln exportierbar |
| Speicherort Export | Speicherdialog pro Export, letzter Pfad wird gemerkt |

## Die vier Seiten

Dazu ein fünfter Reiter im Editor, **„Infos zur Stellenanzeige"** — die Ablage zur
ausgeschriebenen Stelle (Quelle, Kennung, Adresse, Arbeitsort, Arbeitszeit, Vergütung,
Frist, Kontakt aus der Anzeige, Anzeigentext, Notizen). Vollständig freiwillig und
**in keinem Dokument**: keines dieser Felder erreicht das PDF. Er steht hinter der
Abschlussseite und ist kein `Abschnitt` — sonst stünde er im Export zur Wahl.

| Seite | Fest | Pro Bewerbung anpassbar |
|---|---|---|
| 01 Deckblatt | Ein Layout, kein Umschalter in v1 | Zeile über der Jobbezeichnung (vorbelegt „Ihr neuer", frei änderbar), Jobbezeichnung, Foto, Firmenlogo, Textschrift der ganzen Mappe, Farben für Überschriften/Kopfband/Fußband |
| 02 Anschreiben | Kopf-/Fußzeile identisch zum Deckblatt | Freier Text, vorbelegt mit Standardwortlaut, **uneingeschränkt editierbar**; Betreffzeile (leer = aus Deckblattzeile und Position wie bisher), Grußformel, Name und Unterschriftenbild |
| 03 Lebenslauf | Layout A. **Feste A4-Blätter in variabler Anzahl** — `src/components/Blattsatz.tsx` misst die Blockhöhen und verteilt sie, ein fortlaufender Abschnitt bekommt oben „(Fortsetzung)" | Abschnitte, Einträge und Listenzeilen ein- oder ausblenden (je Bewerbung, `ausgeblendet`). Inhalt, Titel und Reihenfolge der Abschnitte pflegt man im Profil |
| 04 Abschlussseite | — | Überschrift und Text (vorbelegt aus den Textvorlagen im Profil), Seitenfarbe, Schriftfarbe, Foto, Schreibschrift der Unterschrift (4 zur Wahl) |

Eine gemeinsame **Überschriftenfarbe** gilt für Deckblatt, Anschreiben und Lebenslauf.
Die Abschlussseite hat eigene Seiten- und Schriftfarbe.

Der Lebenslauf besteht aus frei anlegbaren Abschnitten (`profil.lebenslauf`) in drei
Formen: `eintraege` (datiert, mit Firma/Ort, Zusatz, Logo, höchstens 10 Punkten und
einem Satz davor oder danach), `liste` (Beschriftung und Wert) und `persoenlich` (die
Angaben aus `profil.person`). Bearbeitet wird unter `/profil`. Ältere Profile
(`schemaVersion` 1) wandelt `src/domain/profilUmwandlung.ts` beim ersten Lesen um und
legt die alte Datei als `profil.fassung-1.json` daneben.

Lebenslauf-Inhalte sind kuratierte Wortlaute. Sie werden von Hand gepflegt und gelten
dann für alle Bewerbungen; es gibt keine automatische Umformulierung und keine Fassung
je Bewerbung — der Lebenslauf ist ein Tatsachendokument, an dem man im Gespräch
festgenagelt wird, und er geht bei denselben Personaldienstleistern mehrfach ein.

## Bilder

- **Keine Bildbibliothek, kein Auswahlkatalog.** Jeder Bildplatz zeigt das
  zuletzt dort verwendete Bild; ersetzt wird durch Hochladen von der Festplatte
- Eine neue Bewerbung erbt die zuletzt verwendeten Bilder samt Ausschnitt
- Die Logos im Werdegang gehören zur Station und damit zum Profil, nicht zur
  einzelnen Bewerbung — dieselbe Station trägt in jeder Mappe dasselbe Logo
- Hochgeladene Dateien werden nach `data/images` kopiert — ein Pfad auf die
  Festplatte zeigt eines Tages ins Leere, das Bild in einer verschickten Mappe nicht
- Zuschnitt im Tool (Deckblatt hochformatig, Abschlussseite rund), als Daten
  gespeichert statt ins Bild gebrannt. Das Logo wird nicht zugeschnitten
- **Keine** Freisteller-/Hintergrund-Komposition — fertige Bilder werden hochgeladen

## Seams (bewusste Nahtstellen, nicht in der Oberfläche sichtbar)

Im Code als `// Seam:` markiert. Nicht entfernen, nicht in der UI andeuten.

- **KI-Anbindung.** Mittelfristig soll das Anschreiben aus Stellenanzeige + Stilkorpus
  generiert werden. Vorbereitet: `stellenanzeige.text` (Spalte `stellenanzeige_text`,
  heute ein Freitextfeld ohne Auswertung) ist die Eingabe, `anschreibenAbsaetze` das Ziel.
- **Buchführungstool.** Mittelfristig soll eine separate Komponente die Bewerbungsdaten
  übernehmen und auswerten (Status, Verlauf, Nachweise). Das Datenmodell muss Firma,
  Position, Datum, Sprache und Ansprechpartner als saubere Felder tragen — nicht nur
  eingebettet im Dokumenttext. Die Ablage zur Stellenanzeige gehört dazu: Quelle,
  Kennung, Frist und Kontakt stehen deshalb in eigenen Spalten, nicht in einem
  Textklumpen.

## Ausdrücklich nicht gebaut

DOCX-Export · Anlagenverwaltung · Layout-Umschalter für den Lebenslauf ·
Freisteller-Komposition · URL-Abruf von Stellenanzeigen · KI im Tool · Tracking im Tool

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
