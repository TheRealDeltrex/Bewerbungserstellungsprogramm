# Layout-Befunde aus der Entwurfsphase

Diese Punkte sind beim Bau der Entwürfe aufgefallen und beim Bau der echten
Komponenten verbindlich. Sie betreffen alle vier Seiten, nicht nur den Lebenslauf.

## Die Zeichenreihenfolge ist die Lesereihenfolge

Chromium schreibt Text in der Reihenfolge ins PDF, in der er gezeichnet wird.
Ein Vorsortier-System liest genau diese Reihenfolge. Drei CSS-Konstruktionen
verschieben die Zeichenreihenfolge und wurden dabei alle gemessen — nicht
vermutet:

| Konstruktion | Wirkung im PDF | Ersatz |
|---|---|---|
| `position: relative` / `absolute` an Inhaltselementen | Positionierte Elemente werden **nach** dem gesamten normalen Fluss gezeichnet. Konkret gemessen: mit absolut positionierten Aufzählungszeichen landeten **sämtliche Tätigkeitsschwerpunkte gesammelt am Seitenende**, losgelöst von ihrer Station. | `list-style` + `::marker`; Rasterspalten |
| Grid-/Flex-`order` | Verschiebt Darstellung **und** Zeichenreihenfolge. Die Seitenleiste in Entwurf B landete dadurch vor dem Werdegang. | Platzierung über `grid-column` / `grid-row` — die lässt die Zeichenreihenfolge bei der Markup-Reihenfolge |
| Absolut positionierte Datumsangaben in einer Zeitleiste | Dieselbe Wirkung wie oben | Datum als echte Rasterspalte |

Merksatz: **Position und Reihenfolge über das Raster steuern, nie über
`position` oder `order`.** Ausnahme: Elemente ohne Textinhalt (Fußzeile,
Hintergrundflächen) dürfen positioniert werden.

## Dekoration gehört in den Hintergrund

Linien, Punkte und Achsen sind `background-image` (Verläufe) statt Elemente.
Hintergründe nehmen an der Textreihenfolge nicht teil und können nichts
zerreißen. Zwei Fallstricke dabei:

- Ein Punkt, der auf der Kante seines eigenen Kastens sitzt, wird zur Hälfte
  abgeschnitten — Hintergründe werden am Rahmenkasten beschnitten. Lösung:
  den Punkt auf das übergeordnete Element legen.
- Liegt die Linie als `border` eines Kindelements vor, wird sie **über** den
  Punkt gezeichnet. Lösung: Punkt und Linie als zwei Verläufe auf demselben
  Element; der zuerst genannte liegt oben.

## Sprachniveaus sind Text, keine Balken

Viele Word-Lebensläufe zeigen Sprachkenntnisse als Balkengrafik. Ein Balken trägt
für ein auslesendes System **keine Information**. Im Entwurf steht
„fließend (C1)" als Text.

## Überlauf ist unsichtbar — deshalb wird er gemessen

`.sheet` hat feste Höhe und `overflow: hidden`. Läuft eine Seite über, verschwindet
der Überhang lautlos, im Browser wie im PDF — eine komplette Station kann fehlen,
ohne dass irgendwo ein Fehler erscheint. Genau das ist beim Einbau der Section
„Persönliche Daten" passiert: die Wattever-Station lag hinter der Fußzeile.

Deshalb gilt: **nach jeder Layoutänderung `node tools/verify-fit.mjs` laufen lassen**,
genauso selbstverständlich wie die Textebenen-Prüfung. Das Werkzeug misst je Blatt
den Abstand zwischen dem untersten Inhaltselement und der Oberkante der Fußzeile.
Unter 2 mm — eine halbe Zeile — gilt als Fehler, weil die Seite beim nächsten
Umbruch sonst kippt.

## Nachtrag (12.08.2026): der Lebenslauf fließt nicht mehr

Zwischenzeitlich lief der Lebenslauf als fließendes Dokument mit Chromiums
eigenem Seitenumbruch. Das ist zurückgenommen — er ist wieder ein Stapel fester
`.sheet`-Blätter, nur in variabler Anzahl (`src/components/Blattsatz.tsx`).

Der Grund war nicht der Umbruch selbst, sondern was er verlangte: Satzspiegel
über `@page lebenslauf`, Fußzeile im `tfoot`, Kenntnisliste als Float statt als
Raster. Diese drei Sonderregeln waren der sichtbare Unterschied zum
abgenommenen Entwurf A. Dazu ließ `break-inside: avoid` große Löcher am
Seitenende: eine Station, die nicht mehr ganz passte, wanderte komplett auf die
nächste Seite — derselbe Inhalt brauchte drei Seiten statt zwei.

Die Befunde von damals bleiben als Aussagen über Chromium richtig und sind der
Grund, warum dieser Weg nicht mehr eingeschlagen werden sollte:

- `position: fixed` wiederholt Chromium beim Drucken nicht auf jeder Seite, ein
  `tfoot` schon. Braucht man nicht mehr: bei festen Blättern trägt jedes Blatt
  seine eigene Fußzeile, absolut positioniert wie in base.css.
- Ein Grid zerlegt Chromium beim Drucken nicht, es schiebt es komplett auf die
  nächste Seite. Braucht man nicht mehr: die Kenntnisliste steht wieder als
  Raster, weil sie ohnehin auf ein Blatt kommt.

**Wer wieder auf Fluss umstellen will, holt sich diese drei Sonderregeln zurück
— und damit die Abweichung von der Vorlage.**

## Prüfwerkzeug

`node tools/verify-fit.mjs [html ...]` prüft die Seitenfüllung (siehe oben); ohne
Argumente alle Entwürfe in `design/`. Gemessen wird im Druckmodus, also in der
Geometrie, die auch ins PDF geht.

`node tools/verify-text.mjs <pdf> [--dump]` extrahiert den Text zurück und
prüft auf Verschlüsselung, fehlende Textebene und defekte Zeichen. `--dump`
zeigt die Lesereihenfolge — die muss man ansehen, die kann kein Test bewerten.

Zwei Fallen im Prüfwerkzeug selbst, beide bereits behoben:

- Ohne `PYTHONIOENCODING=utf-8` schreibt Python unter Windows nach cp1252, und
  jeder Umlaut kommt als U+FFFD an. Das sah nach kaputten PDFs aus, war aber
  ein Fehler im Messgerät.
- Die Prüfung auf „Zeichensalat" darf nur U+FFFD und den Privatbereich
  U+E000–U+F8FF melden. `·`, `–`, `€` und Umlaute sind erwünscht.

## Schriften

**Erledigt.** Mitgeliefert werden **Source Sans 3** (Fließtext, humanistische
Grotesk nah an der bisherigen Segoe UI) und **Mr Dafoe** (die Schreibschrift der
Referenzmappe, für die Signatur auf der Abschlussseite). Beide als woff2 aus
`@fontsource`, eingebunden über `design/schriften.css` — eine Quelle für die
Entwürfe (`file://`) und die Anwendung (Bundler). Nicht kopieren: zwei Sätze
Schriftdateien laufen auseinander.

Zwei Dinge, ohne die es nicht funktioniert:

- **`font-display: block`** und **`await document.fonts.ready` vor jedem Druck**
  (in `render.mjs`, `verify-fit.mjs` und der Export-Route). Sonst druckt Chromium
  unter Umständen mit der Ersatzschrift: anderes Schriftbild, anderer Umbruch.
- **`verify-text.mjs` prüft die Einbettung** über `page.get_fonts()`. Eine nicht
  eingebettete Schrift wird beim Empfänger ersetzt. Bei Chromium-Ausgabe schlägt
  das praktisch nie an — die Prüfung ist der Wächter für den Fall, dass die
  Ausgabe später anders entsteht.

Der Wechsel der Schrift ändert die Textmetrik und damit den Umbruch. Nach jedem
Schriftwechsel gehört deshalb `verify-fit.mjs` gelaufen; hier blieb der Umbruch
gleich (cv-a Seite 2: 3,1 mm → 2,9 mm Luft).

## Layoutmaße der Referenzmappe

Aus der Referenzmappe (A4, 595×842 pt):

- Kopfband hell (Firmenlogo mittig), etwa 11 % der Seitenhöhe
- Fußband dunkel mit einzeiliger Kontaktzeile, etwa 6 % der Seitenhöhe
- Deckblattfoto über die volle Seitenbreite, etwa 60 % der Höhe
- Anschreiben-Fließtext etwa 12 mm Zeilenabstand, Blocksatz nicht verwendet
- Abschlussseite: dunkler Vollton, rundes Foto mittig, Unterschrift als Bild
