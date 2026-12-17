# Bewerbungserstellungsprogramm

[Projektseite und Beispielmappe](https://therealdeltrex.github.io/Bewerbungserstellungsprogramm/) · [Aktuelle Version](https://github.com/TheRealDeltrex/Bewerbungserstellungsprogramm/releases/latest)

Erstellt vollständige Bewerbungsmappen als PDF: Deckblatt, Anschreiben, Lebenslauf und
Abschlussseite. Die PDFs haben eine echte Textebene, damit Bewerbermanagement-Systeme
(ATS) und KI-Werkzeuge sie sauber auslesen können, und tragen keinerlei Kopierschutz.

Alle Daten bleiben auf dem eigenen Rechner.

## Stand

Das Programm läuft derzeit als lokale Web-Anwendung. Eine eigenständige Desktop-App mit
Installationsprogramm für Windows, macOS und Linux ist in Arbeit.

## Bewerbung zusammenstellen

Im Profil unter „Lebenslauf“ einen Abschnitt der Form „Projekte zur Auswahl“
anlegen. Beschreiben Sie die Aufgabe, Ihren eigenen Beitrag und das Ergebnis.
Im Reiter „Lebenslauf“ der jeweiligen Bewerbung wählen Sie einzelne Projekte.
Neue Projekte erscheinen erst nach Auswahl. Der Wortlaut bleibt zentral im Profil.

Unter „Mappe & Layout“ legen Sie die Seiten, sichtbare Bilder, Geburtsangaben,
Links und Abstände fest. „Mappe als PDF“ exportiert die gewählte Kombination.
Prüfen Sie auch selbst verfasste Texte und eigene Fußzeilen auf persönliche Angaben.
Für eine andere Firma übernimmt „Gestaltung übernehmen“ Farben, Schrift, eigene
Fotos, Unterschrift und die reguläre Lebenslaufauswahl. „Kopieren“ dupliziert
dagegen auch Brief, Stelleninformationen, Projektauswahl und Logo.

## Voraussetzungen

[Node.js](https://nodejs.org) 24 empfohlen. Die PDF-Prüfung benötigt Python 3
als Befehl `python` mit PyMuPDF. Im Projektordner ausführen:

```
python -m pip install PyMuPDF
npm ci
npx playwright install chromium
npm run dev
```

Danach <http://localhost:3000> im Browser öffnen. Unter Windows genügt ein Doppelklick auf
`Bewerbungserstellungsprogramm starten.cmd`.

## Eigene Daten

Beim ersten Start wird das Beispielprofil `data/seed/beispiel-profil.json` (eine erfundene
Person) nach `data/profil.json` kopiert. Unter **Mein Profil und Lebenslauf** trägt man
dort die eigenen Angaben ein: persönliche Daten, frei benennbare Lebenslauf-Abschnitte
mit ihren Einträgen und die Textvorlagen für neue Bewerbungen. In jeder Bewerbung lässt
sich wählen, welche Abschnitte und Einträge erscheinen.
`data/profil.json`, hochgeladene Bilder (`data/images/`) und die gespeicherten
Bewerbungen (`data/bewerbungen.sqlite`) sind von Git ausgenommen und verlassen den
Rechner nicht.

## Aktualisierung

Vor dem ersten Start die Anwendung beenden und den lokalen Ordner `data/`
sichern. Die Anwendung ergänzt beim Start die SQLite-Datenbank um die
Layoutauswahl (Version 10). Vorhandene Bewerbungen starten mit allen Seiten.
Bei der Installation in einen neuen Ordner die eigenen Daten mit übernehmen.

## Prüfwerkzeuge

```
# Nur in einer frischen Testkopie ohne persönliche Daten
npm run build
node tools/test-mappe.mjs

npm run entwuerfe                                # Entwürfe rendern und Seitenfüllung prüfen
node tools/verify-text.mjs design/out/cv-a.pdf   # Textebene eines PDFs prüfen
```

## Landing Page

Die Website zum Programm liegt in `site/` (reines HTML und CSS, keine Abhängigkeiten).
Sie wird bei jeder Änderung auf `main` über GitHub Actions auf GitHub Pages
veröffentlicht. Die Seitenbilder entstehen aus den Entwürfen in `design/`:

```
node tools/site-bilder.mjs
```

## Lizenz

GNU General Public License, Version 3 oder neuer (GPL-3.0-or-later). Den vollständigen
Text enthält [LICENSE](LICENSE).
