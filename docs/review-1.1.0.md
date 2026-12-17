# Code-Review für Version 1.1.0

## Befunde und Korrekturen

1. **PDF-Umbruch** – Das unsichtbare Messblatt stand außerhalb der gewählten Schriftumgebung. Hilfscontainer ließen bei der Messung den Abstand zwischen Stationen entfallen. `Blattsatz.tsx` wartet auf die ausgewählte Schrift. Messblatt und Ausgabe nutzen dieselben Abstände.
2. **Übernahme fremder Stellendaten** – Eine neue Bewerbung konnte das Logo der letzten Firma enthalten. Der Speicher übernimmt bei der Neuanlage nur persönliche Bilder und beschränkt die Suche auf das aktuelle Profil. Für eine neue Stelle gibt es zusätzlich „Gestaltung übernehmen“. Die vollständige Kopie bleibt verfügbar.
3. **Ungewollte Ergänzung alter Mappen** – Reguläre Profiländerungen gelten weiterhin global. Optionale Projektabschnitte benötigen dagegen eine positive Auswahl pro Bewerbung. Die Datenbankmigration ergänzt die Layoutspalte mit einem leeren Objekt.
4. **Abbruch beim Export** – Das Aufräumen temporärer Dateien läuft jetzt auch bei Überlauf, Browserfehlern und fehlgeschlagener PDF-Prüfung.
5. **Lokaler Betrieb** – Die npm-Startbefehle binden an die lokale Loopback-Adresse. Der für die PDF-Kontrolle benötigte Python-Aufruf ist in der Startanleitung dokumentiert.

## Prüfung

Produktionsbuild mit TypeScript, Playwright-Test mit Beispielprofil und allen fünf Textschriften, Sichtprüfung von Vorschau und PDF, separate Übernahme einer synthetischen Datenbank von Version 9 auf 10. Das Skript `tools/test-mappe.mjs` läuft nach dem Build in einer frischen Testkopie. Es erzeugt Testdaten und lehnt vorhandene Profile oder Datenbanken ab.

## Grenzen

- Der gespeicherte Entwurf bleibt mit dem Profil verbunden. Spätere Änderungen an Wortlauten wirken auch auf alte Entwürfe. Für den exakten Versandstand sollte die exportierte PDF aufbewahrt werden.
- Die Auswahl persönlicher Angaben betrifft strukturierte Felder. Freitext, Bilder und eigene Fußzeilen werden nicht automatisch anonymisiert.
- Die Prüfung der PDF-Textebene ersetzt keinen Test in einem bestimmten Bewerberportal. Ein einzelner zu großer Lebenslaufblock kann weiterhin eine Kürzung erfordern.
- Geprüft wurde die lokale Windows-Umgebung. Es gibt noch keine paketierten Desktop-Installer.
