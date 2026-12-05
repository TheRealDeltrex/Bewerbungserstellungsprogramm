// Die wählbaren Textschriften.
//
// Alle fünf werden ins PDF eingebettet. Drei davon (Calibri, Times New Roman,
// Garamond) sind gekaufte Schriften und liegen auf dem Rechner; sie dürfen nicht
// mit dem Projekt ausgeliefert werden. Für sie steht in `design/schriften.css`
// eine mitgelieferte Ersatzschrift bereit, falls sie einmal fehlen — bei Calibri
// und Times New Roman metrisch kompatibel (gleicher Umbruch), bei Garamond nicht.
//
// Die Signaturschrift (Mr Dafoe) ist nicht Teil der Auswahl — sie gehört zur
// Abschlussseite und ändert sich nicht mit der Textschrift.

export type SchriftId =
  | "calibri"
  | "garamond"
  | "times-new-roman"
  | "ibm-plex-sans"
  | "inter";

export type Schrift = {
  id: SchriftId;
  /** Der Name der CSS-Familie — muss zu design/schriften.css passen. */
  name: string;
  /** Was sie im Dokument bewirkt — als Entscheidungshilfe in der Oberfläche. */
  charakter: string;
  /**
   * Faktor auf die Grundschriftgröße.
   *
   * Die Schriften laufen unterschiedlich breit und hoch. Der Lebenslauf hat
   * aber einen festen Umbruch auf zwei Seiten — ohne Ausgleich fällt er bei den
   * breiteren Schriften hinten heraus. Die Werte sind mit
   * `tools/verify-fit.mjs` eingegrenzt, nicht geschätzt.
   */
  faktor: number;
  /** Serifenschriften brauchen etwas mehr Zeilenabstand, sonst kleben sie. */
  zeilenabstand?: number;
};

export const SCHRIFTEN: Schrift[] = [
  {
    id: "calibri",
    name: "Calibri",
    faktor: 1,
    charakter:
      "Die vertraute Bürogrotesk, weich gerundet und platzsparend. Wirkt neutral bis unauffällig — genau das, was viele Personaler gewohnt sind.",
  },
  {
    id: "garamond",
    name: "Garamond",
    faktor: 0.99,
    zeilenabstand: 1.44,
    charakter:
      "Klassische Renaissance-Antiqua, feiner Strich, sehr ruhig im Textbild. Wirkt gediegen und traditionell; braucht etwas mehr Zeilenabstand.",
  },
  {
    id: "times-new-roman",
    name: "Times New Roman",
    faktor: 0.98,
    zeilenabstand: 1.44,
    charakter:
      "Der Standard aus Zeitung und Behörde. Sehr kompakt, absolut konventionell — nie falsch, aber auch nie eigenständig.",
  },
  {
    id: "ibm-plex-sans",
    name: "IBM Plex Sans",
    faktor: 0.98,
    charakter:
      "Technischer Zug, klare Konstruktion, markantes a und g. Passt zu Maschinenbau und Konstruktion.",
  },
  {
    id: "inter",
    name: "Inter",
    faktor: 0.97,
    charakter:
      "Sehr gleichmäßig und modern, große x-Höhe. Wirkt zeitgemäß, in langen Absätzen etwas kühl.",
  },
];

export const SCHRIFT_STANDARD: SchriftId = "calibri";

// ---- Signaturschriften ----
//
// Nur für den Namenszug auf der Abschlussseite. Als Textschrift kämen sie nie in
// Frage; hier ersetzen sie das eingescannte Unterschriftsbild und bleiben dabei
// echter Text.

export type SignaturSchriftId =
  | "mr-dafoe"
  | "great-vibes"
  | "sacramento"
  | "mrs-saint-delafield";

export type SignaturSchrift = {
  id: SignaturSchriftId;
  name: string;
  charakter: string;
  /** Schriftgrad in pt — die Schriften laufen sehr unterschiedlich groß. */
  groesse: number;
};

export const SIGNATUR_SCHRIFTEN: SignaturSchrift[] = [
  {
    id: "mr-dafoe",
    name: "Mr Dafoe",
    charakter: "Schwungvoll und kräftig — die Schrift der Referenzmappe.",
    groesse: 18,
  },
  {
    id: "great-vibes",
    name: "Great Vibes",
    charakter: "Feiner, gleichmäßiger Schwung, klassisch kalligrafisch.",
    groesse: 19,
  },
  {
    id: "sacramento",
    name: "Sacramento",
    charakter: "Schmal und locker, wirkt wie mit dünnem Stift geschrieben.",
    groesse: 20,
  },
  {
    id: "mrs-saint-delafield",
    name: "Mrs Saint Delafield",
    charakter: "Zarte Kupferstich-Anmutung, sehr elegant, kleiner Strich.",
    groesse: 22,
  },
];

export const SIGNATUR_STANDARD: SignaturSchriftId = "mr-dafoe";

export function signaturSchrift(id: string | undefined): SignaturSchrift {
  return SIGNATUR_SCHRIFTEN.find((s) => s.id === id) ?? SIGNATUR_SCHRIFTEN[0];
}

export function schrift(id: string | undefined): Schrift {
  return SCHRIFTEN.find((s) => s.id === id) ?? SCHRIFTEN[0];
}

/**
 * Der Wert für die CSS-Variable `--schrift`. Die generischen Ersatznamen am Ende
 * greifen nur, wenn gar nichts lädt — dann stimmt der Umbruch nicht mehr, und
 * `tools/verify-text.mjs` meldet die fehlende Einbettung.
 */
export function schriftStapel(id: string | undefined): string {
  const gewaehlt = schrift(id);
  const generisch = gewaehlt.zeilenabstand ? "serif" : "sans-serif";
  return `"${gewaehlt.name}", ${generisch}`;
}

/** Grundschriftgröße inklusive Ausgleichsfaktor. */
export function schriftGroesse(id: string | undefined): string {
  return `calc(9.6pt * ${schrift(id).faktor})`;
}

/** Zeilenabstand der gewählten Schrift; ohne Angabe der Wert aus base.css. */
export function schriftZeilenabstand(id: string | undefined): number | undefined {
  return schrift(id).zeilenabstand;
}
