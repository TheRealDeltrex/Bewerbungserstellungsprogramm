// Das Profil: Fakten, die über alle Bewerbungen gleich bleiben.
//
// Zweisprachig aufgebaut — Fakten einmal, Wortlaute pro Sprache. Die
// `en`-Felder sind im Seed leer und werden von Hand gepflegt; `text()` fällt
// deshalb auf Deutsch zurück, statt eine Lücke ins Dokument zu schreiben.

export type Sprache = "de" | "en";

export type Zweisprachig = { de: string; en: string };

/** Wortlaut in der gewünschten Sprache, mit Rückfall auf Deutsch. */
export function text(w: Zweisprachig | undefined, sprache: Sprache): string {
  if (!w) return "";
  const gewuenscht = w[sprache];
  return gewuenscht?.trim() ? gewuenscht : w.de;
}

export type Station = {
  id: string;
  from: string | null;
  to: string | null;
  /** Vorformatierter Zeitraum aus dem Datensatz, z. B. „10/2024 - 12/2024". */
  period: string;
  role: Zweisprachig;
  organization: string;
  organizationLong?: string;
  location?: string;
  logo?: string;
  note?: Zweisprachig;
  /** Die Notiz steht sonst unter den Punkten; hier steht sie darüber. */
  noteBefore?: boolean;
  bullets?: Zweisprachig[];
  tags: string[];
};

export type Ausbildung = {
  id: string;
  from: string | null;
  to: string | null;
  period: string;
  title: Zweisprachig;
  kind?: Zweisprachig;
  organization: string;
  location?: string;
  detail?: Zweisprachig;
  degree?: Zweisprachig;
  credential?: string;
  tags: string[];
};

export type Auszeit = {
  id: string;
  from: string;
  to: string;
  period: string;
  label: Zweisprachig;
};

export type Profil = {
  profile: {
    id: string;
    firstName: string;
    lastName: string;
    headline: Zweisprachig;
    degreeSuffix: string;
    birthDate: string;
    birthPlace: string;
    address: { street: string; postalCode: string; city: string };
    addressShort: string;
    email: string;
    phone: string;
    footerLine: string;
    links: { label: string; url: string; display?: string }[];
    licences: { de: string; en: string; deLong?: string };
  };
  experience: Station[];
  education: Ausbildung[];
  careerBreaks: Auszeit[];
  careerBreakNote: Zweisprachig;
  /**
   * Wortlaut und Zeitraum der Familienzeit, wie sie im Werdegang steht.
   *
   * Alle drei Felder sind nachgepflegt und dürfen fehlen: der Seed kennt sie
   * nicht, und dann gilt, was `familienzeit()` einsetzt und errechnet. Ohne
   * diesen Rückfall verlöre ein bestehender Datensatz seine erste Station.
   */
  careerBreakTitle?: Zweisprachig;
  careerBreakSubtitle?: Zweisprachig;
  /** Vorformatiert wie bei den Stationen, z. B. „01/2025 – 03/2026". */
  careerBreakPeriod?: string;
  skills: {
    personal: Zweisprachig[];
    professional: Zweisprachig[];
    it: { group: Zweisprachig; items: Zweisprachig[] }[];
    languages: { name: Zweisprachig; level: Zweisprachig; cefr: string | null }[];
    interests: Zweisprachig[];
  };
  coverLetterDefault: Record<
    Sprache,
    { salutationFallback: string; paragraphs: string[]; closing: string }
  >;
  closingPageDefault: Record<Sprache, { headline: string; paragraphs: string[] }>;
};

/**
 * Die Familienzeit als Eintrag des Werdegangs.
 *
 * Sie steht chronologisch als erste Station und nicht als Randnotiz — dort
 * sucht der Leser die Lücke, und ein auslesendes System bekommt sie als
 * datierten Eintrag. Anders als die übrigen Stationen hat sie keine eigene
 * Zeile im Datensatz, sondern entsteht aus den Auszeiten: der Zeitraum spannt
 * von der frühesten bis zur spätesten. Was von Hand gepflegt wurde, gilt vor
 * der Rechnung.
 */
export type Familienzeit = {
  titel: string;
  beschreibung: string;
  zeitraum: string;
  notiz: string;
};

export const FAMILIENZEIT_TITEL = "Familienzeit";
export const FAMILIENZEIT_BESCHREIBUNG =
  "Elternzeit";

export function familienzeit(p: Profil, sprache: Sprache): Familienzeit {
  return {
    titel: text(p.careerBreakTitle, sprache) || FAMILIENZEIT_TITEL,
    beschreibung:
      text(p.careerBreakSubtitle, sprache) || FAMILIENZEIT_BESCHREIBUNG,
    zeitraum: p.careerBreakPeriod?.trim() || auszeitZeitraum(p),
    notiz: text(p.careerBreakNote, sprache),
  };
}

/** Von der frühesten bis zur spätesten Auszeit — „01/2025 – 03/2026". */
export function auszeitZeitraum(p: Profil): string {
  const pausen = p.careerBreaks;
  if (pausen.length === 0) return "";
  const von = pausen.reduce((a, b) => (a.from < b.from ? a : b)).from;
  const bis = pausen.reduce((a, b) => (a.to > b.to ? a : b)).to;
  return `${monat(von)} – ${monat(bis)}`;
}

/** „2025-01" → „01/2025". */
function monat(iso: string): string {
  const [jahr, monatsteil] = iso.split("-");
  return `${monatsteil}/${jahr}`;
}

export function vollerName(p: Profil): string {
  return `${p.profile.firstName} ${p.profile.lastName}`;
}

/** „15.05.1990 in Musterstadt" — das Format des Lebenslaufs. */
export function geburtsangabe(p: Profil): string {
  const [jahr, monat, tag] = p.profile.birthDate.split("-");
  return `${tag}.${monat}.${jahr} in ${p.profile.birthPlace}`;
}
