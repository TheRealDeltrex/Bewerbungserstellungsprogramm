// Misst je Blatt, wie viel Luft zwischen dem untersten sichtbaren Inhalt und
// der Unterkante des Satzspiegels bleibt — in Millimetern, negativ bei Überlauf.
//
// Eine Quelle für beide Nutzer: `tools/verify-fit.mjs` prüft damit die Entwürfe,
// die Export-Route prüft damit jede Mappe, bevor sie gedruckt wird.
//
// Gemessen wird der Textbereich, nicht die Elementbox: Rasterzellen strecken
// ihre Kinder auf die volle Zeilenhöhe, eine Box reicht also bis zum Zellenrand,
// obwohl der Text weit darüber endet. Das ergäbe Fehlalarme.
//
// Ebenso wird eingerechnet, was ein Vorfahr wegschneidet. Ein zugeschnittenes
// Bild ist größer als sein Rahmen — der Zuschnitt vergrößert es ja gerade — und
// ragt darunter hinaus. Sichtbar ist davon nichts, der Rahmen hat
// `overflow: hidden`, und im PDF steht es genauso. Ohne diese Rechnung meldete
// der Export „Seite passt nicht" für ein Deckblatt, das tadellos aussah.

/** Mindestluft: eine halbe Zeile. Darunter kippt die Seite beim nächsten Umbruch. */
export const MIN_MM = 2.0;

/**
 * Läuft im Browser (page.evaluate). Liefert je Blatt Luft und letztes Element.
 * @returns {{seite: number, luftMm: number, letztes: string}[]}
 */
export function messeSeitenfuellung() {
  const mm = 96 / 25.4;
  const ergebnis = [];

  // Muss hier drinstehen: `page.evaluate` überträgt nur diese eine Funktion in
  // den Browser, nichts aus dem Modulumfeld drumherum.
  //
  // Liefert die Unterkante, die tatsächlich zu sehen ist — begrenzt durch jeden
  // Vorfahren, der beschneidet. Das Blatt selbst zählt bewusst nicht mit,
  // obwohl es beschneidet: sonst wäre jeder Überlauf auf denselben Wert
  // gedeckelt und die Meldung verlöre die Angabe, um wie viel eine Seite zu
  // voll ist. Die ist beim Beheben das Nützlichste daran.
  const beschnittenesEnde = (el, blatt, unterkante) => {
    let grenze = unterkante;
    for (let ahn = el.parentElement; ahn && ahn !== blatt; ahn = ahn.parentElement) {
      if (getComputedStyle(ahn).overflowY !== "visible") {
        grenze = Math.min(grenze, ahn.getBoundingClientRect().bottom);
      }
    }
    return grenze;
  };

  document.querySelectorAll(".sheet").forEach((blatt, i) => {
    const fuss = blatt.querySelector(".footer");
    const grenze = fuss
      ? fuss.getBoundingClientRect().top
      : blatt.getBoundingClientRect().bottom;

    let unten = blatt.getBoundingClientRect().top;
    let letztes = "(leer)";

    for (const el of blatt.querySelectorAll("li, p, dd, dt, h1, h2, .entry-band, img")) {
      if (el.closest(".footer")) continue;

      // Bilder haben keinen Textinhalt — dort ist die Box die Wahrheit.
      let kasten;
      if (el.tagName === "IMG") {
        kasten = el.getBoundingClientRect();
      } else {
        const bereich = document.createRange();
        bereich.selectNodeContents(el);
        kasten = bereich.getBoundingClientRect();
        if (kasten.height === 0) continue; // leeres Element
      }

      const sichtbarUnten = beschnittenesEnde(el, blatt, kasten.bottom);

      if (sichtbarUnten > unten) {
        unten = sichtbarUnten;
        letztes = (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 45)
          || `<${el.tagName.toLowerCase()}>`;
      }
    }

    ergebnis.push({
      seite: i + 1,
      luftMm: Number(((grenze - unten) / mm).toFixed(1)),
      letztes,
    });
  });

  return ergebnis;
}
