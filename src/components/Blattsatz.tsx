"use client";

// Verteilt den Lebenslauf auf feste A4-Blätter — so viele, wie der Inhalt
// braucht.
//
// Warum gerechnet wird: Chromiums eigener Seitenumbruch hält eine Station am
// Stück (`break-inside: avoid`) und schiebt sie sonst komplett auf die nächste
// Seite. Das hinterließ große Löcher am Seitenende, und der Lebenslauf sah
// dadurch anders aus als der abgenommene Entwurf A, der jede Seite bis zur
// Fußzeile füllt.
//
// Mit festen Blättern gilt wieder, was für Deckblatt, Anschreiben und
// Abschlussseite immer galt: ein `.sheet` ist eine Seite, die Fußzeile sitzt
// absolut am Blattfuß, und die Kenntnisliste benutzt das Raster aus base.css
// statt des Float-Behelfs, den der Fluss verlangte. Genau diese Sonderregeln
// waren der optische Unterschied zur Vorlage.
//
// Das ist ausdrücklich KEINE zweite Umbruchlogik neben der von Chromium: bei
// festen Blättern bricht Chromium nichts mehr um. Was hier gerechnet wird, ist
// das, was gedruckt wird — die Blätter stehen so im DOM.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type Abschnitt = {
  /** Überschrift; auf Folgeblättern mit „(Fortsetzung)". */
  titel: string;
  /** Unteilbare Blöcke — je eine Station, ein Eintrag, eine Liste. */
  bloecke: React.ReactNode[];
};

/** Ein Posten in der Reihenfolge, in der er auf dem Papier steht. */
type Posten =
  | { art: "kopf" }
  | { art: "titel"; abschnitt: number }
  | { art: "block"; abschnitt: number; block: number };

/** Randabstände fallen je nach Position unterschiedlich aus, und verify-fit
 *  verlangt 2 mm Luft bis zur Fußzeile. */
const PUFFER_MM = 3;

export function Blattsatz({
  messStil,
  abstand,
  kopf,
  abschnitte,
  fusszeile,
}: {
  abstand: string;
  kopf: React.ReactNode;
  abschnitte: Abschnitt[];
  fusszeile: string;
  messStil: React.CSSProperties;
}) {
  const [geladen, setGeladen] = useState(false);
  const messblatt = useRef<HTMLDivElement>(null);
  const [montiert, setMontiert] = useState(false);
  const [blaetter, setBlaetter] = useState<Posten[][] | null>(null);

  useEffect(() => setMontiert(true), []);

  useLayoutEffect(() => {
    if (!montiert) return;
    // Das Portal erbt die Schrift der Mappe nicht. Das Layout zuerst anstoßen,
    // damit document.fonts.ready auch die gerade ausgewählte Schrift abwartet.
    messblatt.current?.getBoundingClientRect();
    let aktiv = true;
    document.fonts.ready.then(() => { if (aktiv) setGeladen(true); });
    return () => { aktiv = false; };
  }, [montiert]);

  useLayoutEffect(() => {
    if (!geladen) return;
    const blatt = messblatt.current;
    if (!montiert || !blatt || blaetter) return;

    const posten = reiheAuf(abschnitte);
    const anker = (p: Posten) =>
      blatt.querySelector<HTMLElement>(`[data-mess="${schluessel(p)}"]`);

    const fuss = blatt.querySelector<HTMLElement>(".footer");
    if (!fuss) return;

    // Nutzbare Höhe: vom oberen Satzspiegelrand bis zur Oberkante der Fußzeile.
    const satzspiegelOben = parseFloat(getComputedStyle(blatt).paddingTop);
    const platz =
      fuss.offsetTop - satzspiegelOben - (PUFFER_MM / 25.4) * 96;

    // Höhe eines Postens: der Abstand zum nächsten schließt die Randabstände
    // mit ein, die zwischen beiden entstehen. Beim letzten bleibt die eigene.
    const hoehen = posten.map((p, i) => {
      const dieser = anker(p);
      if (!dieser) return 0;
      const naechster = i + 1 < posten.length ? anker(posten[i + 1]) : null;
      return naechster ? naechster.offsetTop - dieser.offsetTop : dieser.offsetHeight;
    });

    const titelHoehe = (abschnitt: number) => {
      const i = posten.findIndex((p) => p.art === "titel" && p.abschnitt === abschnitt);
      return i >= 0 ? hoehen[i] : 0;
    };

    const verteilung: Posten[][] = [];
    let laufend: Posten[] = [];
    let belegt = 0;

    const neuesBlatt = (abschnitt: number | null) => {
      verteilung.push(laufend);
      laufend = [];
      // Läuft ein Abschnitt weiter, kostet die Fortsetzungs-Überschrift Platz.
      belegt = abschnitt === null ? 0 : titelHoehe(abschnitt);
    };

    for (let i = 0; i < posten.length; i++) {
      const p = posten[i];
      if (laufend.length > 0 && belegt + hoehen[i] > platz) {
        // Eine Überschrift allein am Blattfuß ist eine Waise — sie wandert
        // mit ihrem ersten Block auf das neue Blatt.
        const letzte = laufend[laufend.length - 1];
        if (letzte.art === "titel") {
          laufend.pop();
          belegt -= hoehen[i - 1];
          neuesBlatt(null);
          laufend.push(letzte);
          belegt += hoehen[i - 1];
        } else {
          neuesBlatt(p.art === "block" ? p.abschnitt : null);
        }
      }
      laufend.push(p);
      belegt += hoehen[i];
    }
    if (laufend.length > 0) verteilung.push(laufend);

    setBlaetter(verteilung);
  }, [geladen, montiert, blaetter, abschnitte]);

  // Export und Prüfwerkzeuge warten auf diese Marke, bevor sie messen oder
  // drucken — sonst arbeiten sie am ungesetzten Stand.
  useEffect(() => {
    if (blaetter) document.documentElement.dataset.blattsatz = "fertig";
    return () => {
      delete document.documentElement.dataset.blattsatz;
    };
  }, [blaetter]);

  return (
    <>
      {montiert && !blaetter ? (
        <Messblatt messStil={messStil} abstand={abstand} ref={messblatt} kopf={kopf} abschnitte={abschnitte} fusszeile={fusszeile} />
      ) : null}
      {(blaetter ?? []).map((posten, i) => (
        <Blatt
          key={i}
          abstand={abstand}
          posten={posten}
          kopf={kopf}
          abschnitte={abschnitte}
          fusszeile={fusszeile}
        />
      ))}
    </>
  );
}

/** Alle Posten in Papierreihenfolge: Kopf, dann je Abschnitt Titel und Blöcke. */
function reiheAuf(abschnitte: Abschnitt[]): Posten[] {
  const posten: Posten[] = [{ art: "kopf" }];
  abschnitte.forEach((abschnitt, i) => {
    posten.push({ art: "titel", abschnitt: i });
    abschnitt.bloecke.forEach((_, b) => posten.push({ art: "block", abschnitt: i, block: b }));
  });
  return posten;
}

function schluessel(p: Posten): string {
  if (p.art === "kopf") return "kopf";
  if (p.art === "titel") return `t${p.abschnitt}`;
  return `${p.abschnitt}-${p.block}`;
}

/** Ein fertiges Blatt. Blöcke desselben Abschnitts stehen in einer `section`,
 *  damit die Abstände dieselben sind wie im Entwurf. */
function Blatt({
  posten,
  abstand,
  kopf,
  abschnitte,
  fusszeile,
}: {
  posten: Posten[];
  abstand: string;
  kopf: React.ReactNode;
  abschnitte: Abschnitt[];
  fusszeile: string;
}) {
  const hatKopf = posten.some((p) => p.art === "kopf");
  const gruppen: { abschnitt: number; eigenerTitel: boolean; bloecke: number[] }[] = [];

  for (const p of posten) {
    if (p.art === "kopf") continue;
    const letzte = gruppen[gruppen.length - 1];
    if (p.art === "titel") {
      gruppen.push({ abschnitt: p.abschnitt, eigenerTitel: true, bloecke: [] });
    } else if (letzte && letzte.abschnitt === p.abschnitt) {
      letzte.bloecke.push(p.block);
    } else {
      // Der Abschnitt läuft von einem früheren Blatt weiter.
      gruppen.push({ abschnitt: p.abschnitt, eigenerTitel: false, bloecke: [p.block] });
    }
  }

  return (
    <div className="sheet lebenslauf" data-abstand={abstand}>
      {hatKopf ? kopf : null}
      {gruppen.map((gruppe, i) => (
        <section className="section" key={i}>
          <h2 className="section-title">
            {abschnitte[gruppe.abschnitt].titel}
            {gruppe.eigenerTitel ? "" : " (Fortsetzung)"}
          </h2>
          {gruppe.bloecke.map((b) => (
            <Knoten key={b}>{abschnitte[gruppe.abschnitt].bloecke[b]}</Knoten>
          ))}
        </section>
      ))}
      <div className="footer">{fusszeile}</div>
    </div>
  );
}

/** Blöcke kommen als fertige Knoten und brauchen hier nur einen Schlüssel. */
function Knoten({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

/** Unsichtbares Blatt zum Messen. Es hängt über ein Portal direkt an `body`:
 *  die Vorschau im Editor steht in einem Kasten mit `zoom`, und darin
 *  gemessene Höhen wären verkleinert. */
function Messblatt({
  messStil,
  ref,
  abstand,
  kopf,
  abschnitte,
  fusszeile,
}: {
  ref: React.Ref<HTMLDivElement>;
  messStil: React.CSSProperties;
  abstand: string;
  kopf: React.ReactNode;
  abschnitte: Abschnitt[];
  fusszeile: string;
}) {
  return createPortal(
    <div aria-hidden style={{ ...messStil, position: "fixed", left: "-20000px", top: 0, width: "210mm" }}>
      <div className="sheet lebenslauf" data-abstand={abstand} ref={ref}>
        <div data-mess="kopf">{kopf}</div>
        {abschnitte.map((abschnitt, i) => (
          <section className="section" key={i}>
            <h2 className="section-title" data-mess={`t${i}`}>
              {abschnitt.titel}
            </h2>
            {abschnitt.bloecke.map((block, b) => (
              <div data-mess={`${i}-${b}`} key={b}>
                {block}
              </div>
            ))}
          </section>
        ))}
        <div className="footer">{fusszeile}</div>
      </div>
    </div>,
    document.body,
  );
}
