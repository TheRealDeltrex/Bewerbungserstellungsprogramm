# Bewerbungserstellungsprogramm

Erstellt vollständige Bewerbungsmappen als PDF: Deckblatt, Anschreiben, Lebenslauf und
Abschlussseite. Die PDFs haben eine echte Textebene, damit Bewerbermanagement-Systeme
(ATS) und KI-Werkzeuge sie sauber auslesen können, und tragen keinerlei Kopierschutz.

Alle Daten bleiben auf dem eigenen Rechner.

## Stand

Das Programm läuft derzeit als lokale Web-Anwendung. Eine eigenständige Desktop-App mit
Installationsprogramm für Windows, macOS und Linux ist in Arbeit.

## Starten (vorläufig)

Voraussetzung: [Node.js](https://nodejs.org) ab Version 22.

```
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

## Prüfwerkzeuge

```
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
