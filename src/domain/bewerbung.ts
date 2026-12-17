// Eine Bewerbung: alles, was sich von Fall zu Fall unterscheidet.
//
// Firma, Position, Datum, Sprache und Ansprechpartner stehen bewusst als eigene
// Felder da und nicht nur eingebettet im Dokumenttext — ein späteres
// Buchführungstool muss sie übernehmen können, ohne PDFs zu parsen.

import type { Profil, Sprache } from "./profile";
import {
  SCHRIFT_STANDARD,
  SIGNATUR_STANDARD,
  type SchriftId,
  type SignaturSchriftId,
} from "./schriften";

/**
 * Bildausschnitt: Bildmitte in Prozent (`x`, `y`) und Vergrößerung (`zoom`).
 *
 * Bewusst Daten statt einer zugeschnittenen Kopie: das hochgeladene Bild bleibt
 * unangetastet, dieselbe Vorlage kann in jeder Bewerbung anders sitzen, und ein
 * verrutschter Ausschnitt ist ein Zahlendreher statt ein verlorenes Original.
 */
export type Zuschnitt = { x: number; y: number; zoom: number };

export const ZUSCHNITT_STANDARD: Zuschnitt = { x: 50, y: 50, zoom: 1 };

/**
 * Die Darstellung eines Ausschnitts — eine Quelle für Dokument und Bedienung,
 * sonst zeigt die Vorschau etwas anderes als das PDF.
 *
 * Zwei Mechanismen wirken zusammen:
 *
 * - `object-position` verschiebt den Bildinhalt in der Achse, in der das Bild
 *   ohnehin über den Rahmen hinausragt (das macht `object-fit: cover`).
 * - `translate` verschiebt zusätzlich das, was durch die Vergrößerung übersteht.
 *   Ohne diesen Teil ließe sich ein vergrößertes Bild nur in einer Achse
 *   bewegen: quer zur Bildrichtung gibt es bei `cover` keinen Überstand, den
 *   `object-position` verschieben könnte.
 *
 * Der Überstand durch die Vergrößerung beträgt je Seite `(zoom - 1) / 2` der
 * Bildgröße — daher der Faktor 50 in der Rechnung.
 */
export function zuschnittStil(wert: Partial<Zuschnitt> | undefined): {
  objectPosition: string;
  transform?: string;
} {
  const z = zuschnitt(wert);
  const objectPosition = `${z.x}% ${z.y}%`;
  if (z.zoom === 1) return { objectPosition };

  const spielraum = (z.zoom - 1) * 50;
  const versatz = (wertProzent: number) => (((50 - wertProzent) / 50) * spielraum).toFixed(2);
  return {
    objectPosition,
    transform: `scale(${z.zoom}) translate(${versatz(z.x)}%, ${versatz(z.y)}%)`,
  };
}

/** Robust gegen Altbestände und Handeingaben: fehlende Werte werden ersetzt. */
export function zuschnitt(wert: Partial<Zuschnitt> | undefined): Zuschnitt {
  return {
    x: begrenze(wert?.x, 0, 100, ZUSCHNITT_STANDARD.x),
    y: begrenze(wert?.y, 0, 100, ZUSCHNITT_STANDARD.y),
    zoom: begrenze(wert?.zoom, 1, 4, ZUSCHNITT_STANDARD.zoom),
  };
}

function begrenze(
  wert: number | undefined,
  min: number,
  max: number,
  ersatz: number,
): number {
  if (typeof wert !== "number" || Number.isNaN(wert)) return ersatz;
  return Math.min(max, Math.max(min, wert));
}

/**
 * Alles, was zur ausgeschriebenen Stelle bekannt ist.
 *
 * Steht in **keinem** Dokument und wird in kein PDF gedruckt — es ist die
 * Ablage zur Bewerbung, damit man Wochen später noch weiß, worauf man sich
 * beworben hat und wo die Anzeige stand. Jedes Feld ist optional; eine
 * Bewerbung ohne eine einzige dieser Angaben ist vollständig.
 *
 * Die Felder stehen einzeln da und nicht als ein Textklumpen: das
 * Buchführungs-Seam muss Frist, Quelle und Kennung übernehmen können, ohne
 * Fließtext zu zerlegen.
 */
export type Stellenanzeige = {
  // Seam: KI-Anbindung. Der Anzeigentext ist die Eingabe für die spätere
  // Anschreiben-Erzeugung, `anschreibenAbsaetze` das Ziel. Heute wird er nicht
  // ausgewertet.
  text?: string;

  /** Wo die Anzeige stand — Portal, Firmenseite, Zeitung, Empfehlung. */
  quelle?: string;
  url?: string;
  /** Kennung der Anzeige beim Arbeitgeber, für Rückfragen und Nachfassen. */
  referenz?: string;
  arbeitsort?: string;
  /** Als `JJJJ-MM-TT`, wie das Datum der Bewerbung. */
  frist?: string;
  verguetung?: string;
  arbeitszeit?: string;

  /** Kontakt aus der Anzeige — nicht zwingend der Ansprechpartner im Brief. */
  kontakt?: string;
  telefon?: string;
  email?: string;

  /** Freie Notizen: Eindrücke, Rückrufe, was beim Nachfassen gesagt wurde. */
  notizen?: string;
};

export const ELEMENTE = {
  deckblatt: "Deckblatt",
  abschluss: "Abschlussseite",
  logo: "Logo auf Deckblatt und Anschreiben",
  fotoDeckblatt: "Foto auf dem Deckblatt",
  fotoAbschluss: "Foto auf der Abschlussseite",
  stationslogos: "Logos im Lebenslauf",
  geburt: "Geburtsdatum und Geburtsort im Lebenslauf",
  links: "Profil- und Portfolio-Links im Lebenslauf",
} as const;

export type Layout = {
  ohneAnredeKomma?: boolean;
  ohne?: (keyof typeof ELEMENTE)[];
  abstand?: "kompakt" | "normal" | "luftig";
  /** Nur ausdrücklich ausgewählte Einträge aus optionalen Abschnitten. */
  auswahl?: string[];
};

export type Bewerbung = {
  layout: Layout;
  id: string;
  profileId: string;
  sprache: Sprache;

  /** Firma und Ansprechpartner — Felder, kein Fließtext. */
  firma: string;
  position: string;
  ansprechpartner?: { anrede?: string; name?: string };
  datum: string;

  /** Bilder und Logo, gewählt aus der Bildbibliothek. */
  logo?: string;
  fotoDeckblatt?: string;
  fotoAbschluss?: string;
  /** Der Unterschriftenzug unter dem Anschreiben. Fehlt er, entfällt das Bild. */
  unterschrift?: string;

  /** Zuschnitt je Bild — als Daten, nicht ins Bild gebrannt. */
  zuschnittDeckblatt?: Zuschnitt;
  zuschnittAbschluss?: Zuschnitt;

  /**
   * Der Name, der in den Dokumenten steht — Deckblatt, Unterschrift im
   * Anschreiben, Namenszug auf der Abschlussseite.
   *
   * Leer heißt: der Name aus dem Profil. Das Feld gibt es, weil das Werkzeug
   * weitergegeben werden soll: wer es benutzt, trägt hier seinen eigenen Namen
   * ein, ohne den Datensatz anfassen zu müssen.
   */
  name: string;
  /** Der Name auf dem Deckblatt fett. */
  nameFett: boolean;

  /** Textschrift der ganzen Mappe (siehe domain/schriften.ts). */
  schrift: SchriftId;
  /** Schreibschrift für den Namenszug auf der Abschlussseite. */
  signaturSchrift: SignaturSchriftId;

  /**
   * Die Zeile über der Jobbezeichnung auf dem Deckblatt. Vorbelegt mit
   * „Ihr neuer", aber frei änderbar — „Ihre neue", „Verstärkung als" oder ganz
   * leer sind genauso gültig.
   */
  deckblattZeile: string;

  /** Eine Überschriftenfarbe für Deckblatt, Anschreiben und Lebenslauf. */
  akzentfarbe: string;
  /** Kopf- und Fußband von Deckblatt und Anschreiben. */
  kopfzeilenfarbe: string;
  fusszeilenfarbe: string;
  /** Die Abschlussseite hat eigene Seiten- und Schriftfarbe. */
  abschlussSeitenfarbe: string;
  abschlussSchriftfarbe: string;

  /**
   * Die Betreffzeile des Anschreibens.
   *
   * Leer heißt: aus Deckblattzeile und Position zusammengesetzt, wie bisher.
   * Ein eigener Wortlaut überschreibt das — und läuft dann der Position nicht
   * mehr hinterher, das ist der Preis der freien Zeile.
   */
  anschreibenBetreff?: string;

  /** Frei editierbar, vorbelegt aus den Vorlagen im Profil. */
  anschreibenAbsaetze: string[];

  /**
   * Die Grußformel über der Unterschrift („Viele Grüße sendet,").
   *
   * `undefined` heißt: noch nie angefasst, es gilt der Wortlaut aus dem Profil.
   * Ein leerer Text ist eine gültige Antwort und lässt die Zeile entfallen —
   * deshalb reicht „leer = Vorlage" hier nicht.
   */
  anschreibenGruss?: string;

  /**
   * Überschrift und Absätze der Abschlussseite. Wie bei der Grußformel heißt
   * `undefined`: es gilt der Wortlaut aus den Vorlagen im Profil.
   */
  abschlussTitel?: string;
  abschlussAbsaetze?: string[];

  /**
   * Was der Lebenslauf dieser Bewerbung weglässt: Kennungen von Abschnitten,
   * Einträgen und Zeilen aus dem Profil. Ausgeblendet statt ausgewählt, damit
   * neue reguläre Einträge in allen Bewerbungen sofort erscheinen.
   */
  ausgeblendet: string[];

  /**
   * Die Ablage zur ausgeschriebenen Stelle. Steht in keinem Dokument — sie
   * ändert am PDF nichts, in keinem Feld.
   */
  stellenanzeige: Stellenanzeige;
};

/** Der Betreff: der eingetragene, sonst Deckblattzeile plus Position. */
export function betreff(b: Bewerbung): string {
  const eigener = b.anschreibenBetreff?.trim();
  if (eigener) return eigener;
  return [b.deckblattZeile, b.position].filter(Boolean).join(" ");
}

/** Der Name für die Dokumente: der eingetragene, sonst der aus dem Profil. */
export function dokumentName(b: Bewerbung, profilName: string): string {
  return b.name.trim() || profilName;
}

/**
 * Initialen für den Dateinamen: „Alex Beispiel" → „AB".
 *
 * Bindestriche zählen als Wortgrenze („Anna-Lena Meier" → „ALM"). Mehr als vier
 * Buchstaben ergeben keinen brauchbaren Dateinamen mehr, deshalb wird dort
 * abgeschnitten.
 */
export function initialen(name: string): string {
  return name
    .split(/[\s-]+/)
    .map((wort) => wort.trim())
    .filter((wort) => wort.length > 0)
    .map((wort) => wort[0].toLocaleUpperCase("de-DE"))
    .join("")
    .slice(0, 4);
}

/** Anrede aus den Feldern, mit Rückfall auf den neutralen Wortlaut. */
export function anrede(b: Bewerbung, fallback: string): string {
  const person = b.ansprechpartner;
  if (!person?.name?.trim()) return b.layout.ohneAnredeKomma ? fallback.replace(/,\s*$/, "") : fallback;
  const anredeWort = person.anrede?.trim() || "Sehr geehrte(r)";
  return `${anredeWort} ${person.name}${b.layout.ohneAnredeKomma ? "" : ","}`;
}

/** Platzhalter der Vorlagentexte füllen. Unbekannte bleiben unangetastet. */
export function fuelle(
  vorlage: string,
  werte: Record<string, string | undefined>,
): string {
  return vorlage.replace(/\{\{(\w+)\}\}/g, (treffer, name: string) => {
    const wert = werte[name];
    return wert === undefined ? treffer : wert;
  });
}

/**
 * Eine Bewerbung mit allen Vorgabewerten: Farben und Schriften der
 * Referenzmappe, Texte aus den Vorlagen im Profil, keine Bilder. Grundlage
 * jeder neuen Bewerbung und der Lebenslauf-Vorschau im Profil.
 */
export function vorgabeBewerbung(profil: Profil, id: string, datum: string): Bewerbung {
  return {
    id,
    profileId: profil.id,
    sprache: "de",
    firma: "",
    position: "",
    datum,
    zuschnittDeckblatt: ZUSCHNITT_STANDARD,
    zuschnittAbschluss: ZUSCHNITT_STANDARD,
    schrift: SCHRIFT_STANDARD,
    signaturSchrift: SIGNATUR_STANDARD,
    name: "",
    nameFett: false,
    deckblattZeile: "Ihr neuer",
    akzentfarbe: "#1c4e80",
    kopfzeilenfarbe: "#e9e9ea",
    fusszeilenfarbe: "#3c3c3b",
    abschlussSeitenfarbe: "#3c3c3b",
    abschlussSchriftfarbe: "#ffffff",
    anschreibenAbsaetze: profil.vorlagen.anschreiben.absaetze,
    anschreibenGruss: profil.vorlagen.anschreiben.gruss,
    abschlussTitel: profil.vorlagen.abschluss.titel,
    abschlussAbsaetze: profil.vorlagen.abschluss.absaetze,
    // Der ganze Lebenslauf; ausblenden lässt sich je Bewerbung.
    ausgeblendet: [],
    layout: {},
    // Die Ablage zur Stelle ist vollständig freiwillig und startet leer.
    stellenanzeige: {},
  };
}

/** Einheitliche Auswahl für Editor, Vorschau und Druck. */
export function ausgeblendeteKennungen(profil: Profil, b: Bewerbung): Set<string> {
  const aus = new Set(b.ausgeblendet);
  const an = new Set(b.layout.auswahl);
  for (const a of profil.lebenslauf) {
    if (!a.optional) continue;
    for (const e of a.eintraege) {
      if (!an.has(e.id)) aus.add(e.id);
    }
  }
  return aus;
}

export function optionaleKennungen(profil: Profil): string[] {
  return profil.lebenslauf.flatMap((a) => a.optional ? a.eintraege.map((e) => e.id) : []);
}
