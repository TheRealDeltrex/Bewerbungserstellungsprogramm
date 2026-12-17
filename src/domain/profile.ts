// Das Profil: alles, was über alle Bewerbungen gleich bleibt.
//
// Der Lebenslauf besteht aus frei anlegbaren Abschnitten. Jeder Abschnitt hat
// eine von drei Formen:
//
//   - "eintraege": datierte Einträge mit Bezeichnung, Firma/Ort, Logo,
//     Punkten und einem Satz (Werdegang, Ausbildung, Ehrenamt, …)
//   - "liste": Zeilen aus Beschriftung und Wert (Kenntnisse, Sprachen, …)
//   - "persoenlich": die persönlichen Angaben aus `person`
//
// Titel, Reihenfolge und Inhalt bestimmt die Person selbst. Eine Bewerbung
// kann einzelne Abschnitte und Einträge ausblenden, ändert aber nie deren
// Wortlaut: der Lebenslauf ist ein Tatsachendokument und soll in jeder Mappe
// gleich lauten.

export type Sprache = "de" | "en";

export const PROFIL_SCHEMA = 2;

/** Höchstzahl der Punkte je Eintrag — mehr liest niemand, und die Seite läuft über. */
export const MAX_PUNKTE = 10;

export type Verweis = { beschriftung: string; url: string };

export type Person = {
  vorname: string;
  nachname: string;
  /** Berufsbezeichnung unter dem Namen, z. B. „Projektkoordination". */
  berufsbezeichnung: string;
  /** Akademischer Grad hinter der Berufsbezeichnung, z. B. „B.A.". */
  titelzusatz: string;
  /** `JJJJ-MM-TT` oder leer — die Angabe ist freiwillig. */
  geburtsdatum: string;
  geburtsort: string;
  strasse: string;
  plz: string;
  ort: string;
  telefon: string;
  email: string;
  verweise: Verweis[];
  /**
   * Fußzeile aller Seiten. Leer heißt: aus Adresse, Telefon und E-Mail
   * zusammengesetzt (siehe `fusszeile()`).
   */
  fusszeile: string;
};

export type Eintrag = {
  id: string;
  /** Frei formuliert, z. B. „04/2022 – heute" oder „Abschluss 07/2018". */
  zeitraum: string;
  titel: string;
  /** Firma, Schule, Hochschule … */
  organisation: string;
  ort: string;
  /** Zusatz hinter Firma und Ort, z. B. der Abschluss. */
  zusatz: string;
  /** Dateiname in `data/images`, oder leer. */
  logo: string;
  punkte: string[];
  /** Ein Satz unter (oder über) den Punkten. */
  notiz: string;
  notizVorn: boolean;
};

export type Zeile = { id: string; beschriftung: string; wert: string };

export type Abschnittsart = "eintraege" | "liste" | "persoenlich";

export type LebenslaufAbschnitt = {
  id: string;
  titel: string;
  art: Abschnittsart;
  /** Nur bei `eintraege`: Firma/Ort in einem farbigen Band hervorheben. */
  band: boolean;
  /** Neue Einträge in diesem Abschnitt erst nach Auswahl zeigen. */
  optional?: boolean;
  eintraege: Eintrag[];
  zeilen: Zeile[];
};

export type Profil = {
  schemaVersion: typeof PROFIL_SCHEMA;
  id: string;
  person: Person;
  lebenslauf: LebenslaufAbschnitt[];
  vorlagen: {
    anschreiben: { anrede: string; absaetze: string[]; gruss: string };
    abschluss: { titel: string; absaetze: string[] };
  };
};

export const ABSCHNITTSARTEN: { id: Abschnittsart; titel: string; hinweis: string }[] = [
  {
    id: "eintraege",
    titel: "Einträge mit Zeitraum",
    hinweis: "Für Werdegang, Ausbildung, Weiterbildung, Ehrenamt …",
  },
  {
    id: "liste",
    titel: "Liste aus Beschriftung und Wert",
    hinweis: "Für Kenntnisse, Sprachen, Interessen …",
  },
  {
    id: "persoenlich",
    titel: "Persönliche Daten",
    hinweis: "Zeigt Adresse, Geburtsdatum, Telefon, E-Mail und Links.",
  },
];

export function vollerName(p: Profil): string {
  return [p.person.vorname, p.person.nachname].filter(Boolean).join(" ");
}

/** „15.05.1990 in Musterstadt" — fehlende Teile fallen weg. */
export function geburtsangabe(p: Profil): string {
  const { geburtsdatum, geburtsort } = p.person;
  const [jahr, monat, tag] = geburtsdatum.split("-");
  const datum = jahr && monat && tag ? `${tag}.${monat}.${jahr}` : "";
  if (datum && geburtsort) return `${datum} in ${geburtsort}`;
  return datum || (geburtsort ? `in ${geburtsort}` : "");
}

export function adresse(p: Profil): string {
  const { strasse, plz, ort } = p.person;
  const stadt = [plz, ort].filter(Boolean).join(" ");
  return [strasse, stadt].filter(Boolean).join(", ");
}

/** Die Fußzeile: eingetragen, sonst Adresse | Telefon | E-Mail. */
export function fusszeile(p: Profil): string {
  if (p.person.fusszeile.trim()) return p.person.fusszeile;
  return [adresse(p), p.person.telefon, p.person.email]
    .filter((teil) => teil.trim())
    .join("  |  ");
}

/** Die URL ohne `https://` und `www.` — so steht sie lesbar im Dokument. */
export function anzeigeUrl(url: string): string {
  return url.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
}

export function neueKennung(praefix: string): string {
  return `${praefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function leererEintrag(): Eintrag {
  return {
    id: neueKennung("e"),
    zeitraum: "",
    titel: "",
    organisation: "",
    ort: "",
    zusatz: "",
    logo: "",
    punkte: [],
    notiz: "",
    notizVorn: false,
  };
}

export function leererAbschnitt(art: Abschnittsart, titel: string): LebenslaufAbschnitt {
  return {
    id: neueKennung("a"),
    titel,
    art,
    band: art === "eintraege",
    eintraege: [],
    zeilen: [],
  };
}

/** Alle Kennungen, die eine Bewerbung ausblenden kann: Abschnitte und Einträge. */
export function alleKennungen(p: Profil): string[] {
  return p.lebenslauf.flatMap((a) => [
    a.id,
    ...a.eintraege.map((e) => e.id),
    ...a.zeilen.map((z) => z.id),
  ]);
}
