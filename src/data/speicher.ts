// Speicher hinter einem Interface: Bewerbungen in SQLite, das Profil noch als
// Datei. Der Rest der Anwendung kennt nur `Speicher` — kein harter Pfad
// außerhalb dieser Datei und `db.ts`.

import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import type { Profil, Zweisprachig } from "@/domain/profile";
import type { Bewerbung, Stellenanzeige, Zuschnitt } from "@/domain/bewerbung";
import { zuschnitt } from "@/domain/bewerbung";
import {
  schrift,
  SCHRIFT_STANDARD,
  signaturSchrift,
  SIGNATUR_STANDARD,
} from "@/domain/schriften";
import { db } from "@/data/db";

export type Kurzfassung = {
  id: string;
  firma: string;
  position: string;
  datum: string;
  geaendertAm: string;
};

/** Die frei formulierbaren Angaben einer Station des Werdegangs. */
export type Stationstext = {
  rolle: string;
  organisation: string;
  ort: string;
  notiz: string;
  /** Die Notiz über die Punkte statt darunter. */
  notizVorn: boolean;
};

/** Die frei formulierbaren Angaben der Familienzeit im Werdegang. */
export type Familienzeittext = {
  titel: string;
  beschreibung: string;
  zeitraum: string;
  notiz: string;
};

export interface Speicher {
  profil(profileId: string): Promise<Profil>;
  /** Ändert die Unterpunkte einer Station. Gilt für alle Bewerbungen. */
  stationsPunkteSichern(
    profileId: string,
    stationId: string,
    punkte: string[],
  ): Promise<void>;
  /** Ändert Benennung und Notiz einer Station. Gilt für alle Bewerbungen. */
  stationsTextSichern(
    profileId: string,
    stationId: string,
    text: Stationstext,
  ): Promise<void>;
  /** Ändert Wortlaut und Zeitraum der Familienzeit. Gilt für alle Bewerbungen. */
  familienzeitSichern(profileId: string, eingabe: Familienzeittext): Promise<void>;
  /** Setzt oder entfernt das Logo einer Station. Gilt für alle Bewerbungen. */
  stationsLogoSichern(
    profileId: string,
    stationId: string,
    datei: string | undefined,
  ): Promise<void>;
  bewerbung(id: string): Promise<Bewerbung>;
  bewerbungen(): Promise<Kurzfassung[]>;
  anlegen(profileId: string): Promise<string>;
  /** Kopie einer bestehenden Bewerbung, zum Anpassen statt Neuanfangen. */
  duplizieren(id: string): Promise<string>;
  sichern(bewerbung: Bewerbung): Promise<void>;
  loeschen(id: string): Promise<void>;
  bildAufnehmen(name: string, inhalt: Uint8Array): Promise<string>;
}

const wurzel = process.cwd();

/**
 * Das eigene Profil. Es liegt außerhalb von `seed/` und ist von Git
 * ausgenommen: persönliche Daten gehören nicht ins Repository. Fehlt es, wird
 * es beim ersten Zugriff aus dem Beispielprofil angelegt.
 */
const PROFIL = path.join(wurzel, "data", "profil.json");
const BEISPIEL = path.join(wurzel, "data", "seed", "beispiel-profil.json");
const BILDER = path.join(wurzel, "data", "images");

/** Mehr Unterpunkte liest ohnehin niemand — und die Seite läuft über. */
export const MAX_PUNKTE = 10;

type Zeile = {
  id: string;
  profile_id: string;
  sprache: string;
  firma: string;
  position: string;
  anrede: string | null;
  ansprechpartner: string | null;
  datum: string;
  logo: string | null;
  foto_deckblatt: string | null;
  foto_abschluss: string | null;
  unterschrift: string | null;
  schrift: string;
  signatur_schrift: string;
  name: string;
  name_fett: number;
  deckblatt_zeile: string;
  akzentfarbe: string;
  kopfzeilen_farbe: string;
  fusszeilen_farbe: string;
  abschluss_seitenfarbe: string;
  abschluss_schriftfarbe: string;
  anschreiben: string;
  anschreiben_betreff: string | null;
  anschreiben_gruss: string | null;
  abschluss_titel: string | null;
  abschluss_absaetze: string | null;
  stationen: string;
  ausbildung: string;
  stellenanzeige_text: string | null;
  stellenanzeige_quelle: string | null;
  stellenanzeige_url: string | null;
  stellenanzeige_referenz: string | null;
  stellenanzeige_arbeitsort: string | null;
  stellenanzeige_frist: string | null;
  stellenanzeige_verguetung: string | null;
  stellenanzeige_arbeitszeit: string | null;
  stellenanzeige_kontakt: string | null;
  stellenanzeige_telefon: string | null;
  stellenanzeige_email: string | null;
  stellenanzeige_notizen: string | null;
  zuschnitt_deckblatt: string | null;
  zuschnitt_abschluss: string | null;
  erstellt_am: string;
  geaendert_am: string;
};

/**
 * Die Ablage zur Stelle aus der Zeile. Leere Spalten fallen weg — ein Feld, das
 * nie ausgefüllt wurde, soll auch keinen leeren Text tragen.
 */
function leseStellenanzeige(z: Zeile): Stellenanzeige {
  const wert = (spalte: string | null) => spalte ?? undefined;
  return {
    text: wert(z.stellenanzeige_text),
    quelle: wert(z.stellenanzeige_quelle),
    url: wert(z.stellenanzeige_url),
    referenz: wert(z.stellenanzeige_referenz),
    arbeitsort: wert(z.stellenanzeige_arbeitsort),
    frist: wert(z.stellenanzeige_frist),
    verguetung: wert(z.stellenanzeige_verguetung),
    arbeitszeit: wert(z.stellenanzeige_arbeitszeit),
    kontakt: wert(z.stellenanzeige_kontakt),
    telefon: wert(z.stellenanzeige_telefon),
    email: wert(z.stellenanzeige_email),
    notizen: wert(z.stellenanzeige_notizen),
  };
}

/** JSON aus der Datenbank, mit Rückfall auf den Standardausschnitt. */
function leseZuschnitt(roh: string | null): Zuschnitt {
  if (!roh) return zuschnitt(undefined);
  try {
    return zuschnitt(JSON.parse(roh) as Partial<Zuschnitt>);
  } catch {
    return zuschnitt(undefined);
  }
}

class SqliteSpeicher implements Speicher {
  async profil(_profileId: string): Promise<Profil> {
    if (!existsSync(PROFIL)) {
      await mkdir(path.dirname(PROFIL), { recursive: true });
      await copyFile(BEISPIEL, PROFIL);
    }
    const roh = await readFile(PROFIL, "utf8");
    return JSON.parse(roh) as Profil;
  }

  /**
   * Unterpunkte einer Station ändern.
   *
   * Sie gehören zum Profil, nicht zur einzelnen Bewerbung: derselbe Werdegang
   * geht bei denselben Personaldienstleistern mehrfach ein, und
   * unterschiedliche Fassungen derselben Station wären dort ein Widerspruch.
   * Deshalb wirkt die Änderung auf alle Bewerbungen.
   */
  async stationsPunkteSichern(
    profileId: string,
    stationId: string,
    punkte: string[],
  ): Promise<void> {
    const profil = await this.profil(profileId);
    const station = profil.experience.find((e) => e.id === stationId);
    if (!station) throw new Error(`Station ${stationId} gibt es nicht.`);

    const alt = station.bullets ?? [];
    station.bullets = punkte.slice(0, MAX_PUNKTE).map((de, i) => ({
      de,
      // Englische Wortlaute bleiben erhalten, solange die Zeile an ihrer Stelle
      // steht — sie werden von Hand gepflegt und sind teuer.
      en: alt[i]?.en ?? "",
    }));

    await this.profilSchreiben(profil);
  }

  /**
   * Benennung und Notiz einer Station ändern.
   *
   * Wie die Unterpunkte gehören sie zum Profil und nicht zur einzelnen
   * Bewerbung — derselbe Werdegang geht mehrfach bei denselben Stellen ein.
   *
   * Die Notiz ist der Satz, der bei manchen Stationen unter den Punkten steht
   * („Die Stelle wurde im Rahmen der Coronapandemie gestrichen."). `notizVorn`
   * hebt sie über die Punkte: mal ist sie eine Einordnung der Station, mal
   * eine Nachbemerkung zu den Punkten.
   */
  async stationsTextSichern(
    profileId: string,
    stationId: string,
    eingabe: Stationstext,
  ): Promise<void> {
    const profil = await this.profil(profileId);
    const station = profil.experience.find((e) => e.id === stationId);
    if (!station) throw new Error(`Station ${stationId} gibt es nicht.`);

    // Englische Wortlaute bleiben stehen — sie werden von Hand gepflegt.
    station.role = { de: eingabe.rolle, en: station.role?.en ?? "" };
    station.organization = eingabe.organisation;
    station.location = eingabe.ort || undefined;
    station.note = eingabe.notiz
      ? { de: eingabe.notiz, en: station.note?.en ?? "" }
      : undefined;
    // Nur der Sonderfall wird vermerkt — der Regelfall steht nicht im Datensatz.
    station.noteBefore = eingabe.notiz && eingabe.notizVorn ? true : undefined;

    await this.profilSchreiben(profil);
  }

  /**
   * Wortlaut und Zeitraum der Familienzeit ändern.
   *
   * Sie ist die einzige Station ohne eigene Zeile im Datensatz: Zeitraum und
   * Text entstehen aus den Auszeiten. Gespeichert wird deshalb nur, was von der
   * Vorgabe abweicht — wer ein Feld leert, bekommt die Vorgabe zurück, statt
   * eine leere Zeile in den Lebenslauf zu schreiben.
   */
  async familienzeitSichern(
    profileId: string,
    eingabe: Familienzeittext,
  ): Promise<void> {
    const profil = await this.profil(profileId);
    const zweisprachig = (
      wert: string,
      alt: Zweisprachig | undefined,
    ): Zweisprachig | undefined =>
      // Englische Wortlaute bleiben stehen — sie werden von Hand gepflegt.
      wert ? { de: wert, en: alt?.en ?? "" } : undefined;

    profil.careerBreakTitle = zweisprachig(eingabe.titel, profil.careerBreakTitle);
    profil.careerBreakSubtitle = zweisprachig(
      eingabe.beschreibung,
      profil.careerBreakSubtitle,
    );
    profil.careerBreakPeriod = eingabe.zeitraum || undefined;
    profil.careerBreakNote = {
      de: eingabe.notiz,
      en: profil.careerBreakNote?.en ?? "",
    };

    await this.profilSchreiben(profil);
  }

  /** Setzt oder entfernt das Logo einer Station. Gilt für alle Bewerbungen. */
  async stationsLogoSichern(
    profileId: string,
    stationId: string,
    datei: string | undefined,
  ): Promise<void> {
    const profil = await this.profil(profileId);
    const station = profil.experience.find((e) => e.id === stationId);
    if (!station) throw new Error(`Station ${stationId} gibt es nicht.`);

    station.logo = datei;
    await this.profilSchreiben(profil);
  }

  /** Die eine Stelle, an der das Profil zurückgeschrieben wird. */
  private async profilSchreiben(profil: Profil): Promise<void> {
    await writeFile(
      PROFIL,
      JSON.stringify(profil, null, 2) + "\n",
      "utf8",
    );
  }

  async bewerbungen(): Promise<Kurzfassung[]> {
    const zeilen = db()
      .prepare(
        `SELECT id, firma, position, datum, geaendert_am
           FROM bewerbung ORDER BY geaendert_am DESC`,
      )
      .all() as Pick<Zeile, "id" | "firma" | "position" | "datum" | "geaendert_am">[];

    return zeilen.map((z) => ({
      id: z.id,
      firma: z.firma,
      position: z.position,
      datum: z.datum,
      geaendertAm: z.geaendert_am,
    }));
  }

  async bewerbung(id: string): Promise<Bewerbung> {
    const zeile = db()
      .prepare("SELECT * FROM bewerbung WHERE id = ?")
      .get(id) as Zeile | undefined;

    if (!zeile) throw new Error(`Bewerbung ${id} gibt es nicht.`);

    return {
      id: zeile.id,
      profileId: zeile.profile_id,
      sprache: zeile.sprache === "en" ? "en" : "de",
      firma: zeile.firma,
      position: zeile.position,
      ansprechpartner: zeile.ansprechpartner
        ? { anrede: zeile.anrede ?? undefined, name: zeile.ansprechpartner }
        : undefined,
      datum: zeile.datum,
      logo: zeile.logo ?? undefined,
      fotoDeckblatt: zeile.foto_deckblatt ?? undefined,
      fotoAbschluss: zeile.foto_abschluss ?? undefined,
      unterschrift: zeile.unterschrift ?? undefined,
      zuschnittDeckblatt: leseZuschnitt(zeile.zuschnitt_deckblatt),
      zuschnittAbschluss: leseZuschnitt(zeile.zuschnitt_abschluss),
      schrift: schrift(zeile.schrift).id,
      signaturSchrift: signaturSchrift(zeile.signatur_schrift).id,
      name: zeile.name,
      nameFett: zeile.name_fett === 1,
      deckblattZeile: zeile.deckblatt_zeile,
      akzentfarbe: zeile.akzentfarbe,
      kopfzeilenfarbe: zeile.kopfzeilen_farbe,
      fusszeilenfarbe: zeile.fusszeilen_farbe,
      abschlussSeitenfarbe: zeile.abschluss_seitenfarbe,
      abschlussSchriftfarbe: zeile.abschluss_schriftfarbe,
      anschreibenAbsaetze: JSON.parse(zeile.anschreiben) as string[],
      // NULL heißt „nie angefasst": es gilt der Wortlaut aus dem Profil.
      anschreibenBetreff: zeile.anschreiben_betreff ?? undefined,
      anschreibenGruss: zeile.anschreiben_gruss ?? undefined,
      abschlussTitel: zeile.abschluss_titel ?? undefined,
      abschlussAbsaetze:
        zeile.abschluss_absaetze === null
          ? undefined
          : (JSON.parse(zeile.abschluss_absaetze) as string[]),
      stationen: JSON.parse(zeile.stationen) as string[],
      ausbildung: JSON.parse(zeile.ausbildung) as string[],
      stellenanzeige: leseStellenanzeige(zeile),
    };
  }

  /** Neue Bewerbung mit den Standardwerten des Profils. */
  async anlegen(profileId: string): Promise<string> {
    const profil = await this.profil(profileId);
    const jetzt = new Date().toISOString();
    const id = kennung();

    // Es gibt keine Bildbibliothek. Jeder Bildplatz startet mit dem, was zuletzt
    // dort stand — meist bleiben Foto und Unterschrift über viele Bewerbungen
    // gleich, das Firmenlogo nicht. Wer etwas anderes will, lädt es hoch.
    const zuletzt = db()
      .prepare(
        `SELECT logo, foto_deckblatt, foto_abschluss, unterschrift,
                zuschnitt_deckblatt, zuschnitt_abschluss
           FROM bewerbung ORDER BY geaendert_am DESC LIMIT 1`,
      )
      .get() as
      | Pick<
          Zeile,
          | "logo"
          | "foto_deckblatt"
          | "foto_abschluss"
          | "unterschrift"
          | "zuschnitt_deckblatt"
          | "zuschnitt_abschluss"
        >
      | undefined;

    const entwurf: Bewerbung = {
      id,
      profileId: profil.profile.id,
      sprache: "de",
      firma: "",
      position: "",
      datum: heute(),
      logo: zuletzt?.logo ?? undefined,
      fotoDeckblatt: zuletzt?.foto_deckblatt ?? undefined,
      fotoAbschluss: zuletzt?.foto_abschluss ?? undefined,
      unterschrift: zuletzt?.unterschrift ?? undefined,
      zuschnittDeckblatt: leseZuschnitt(zuletzt?.zuschnitt_deckblatt ?? null),
      zuschnittAbschluss: leseZuschnitt(zuletzt?.zuschnitt_abschluss ?? null),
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
      anschreibenAbsaetze: profil.coverLetterDefault.de.paragraphs,
      anschreibenGruss: profil.coverLetterDefault.de.closing,
      abschlussTitel: profil.closingPageDefault.de.headline,
      abschlussAbsaetze: profil.closingPageDefault.de.paragraphs,
      // Alle Stationen des Profils, in der Reihenfolge des Datensatzes.
      // Auswahl und Reihenfolge lassen sich je Bewerbung ändern.
      stationen: profil.experience.map((s) => s.id),
      ausbildung: profil.education.map((a) => a.id),
      // Die Ablage zur Stelle ist vollständig freiwillig und startet leer.
      stellenanzeige: {},
    };

    this.einfuegen(entwurf, jetzt);
    return id;
  }

  /**
   * Legt eine Kopie einer bestehenden Bewerbung an.
   *
   * Kopiert wird alles: Farben, Schriften, Bilder samt Ausschnitt, der
   * Anschreibentext und die Auswahl für den Lebenslauf. Genau dafür ist die
   * Kopie da — man passt eine frühere Bewerbung an, statt neu anzufangen.
   *
   * Zwei Werte werden bewusst verändert:
   *   - Das Datum ist das von heute. Eine Kopie ist eine neue Bewerbung.
   *   - An den Firmennamen kommt „(Kopie)". Das steht in der Übersicht, in der
   *     Kopfzeile des Editors und auf dem Deckblatt — eine Mappe, in der noch
   *     die Firma der Vorlage steht, ist der peinlichste Fehler, den dieses
   *     Werkzeug zulassen kann. Der Zusatz verschwindet, sobald der Name
   *     überschrieben wird.
   */
  async duplizieren(id: string): Promise<string> {
    const vorlage = await this.bewerbung(id);
    const jetzt = new Date().toISOString();
    const neu = kennung();

    this.einfuegen(
      {
        ...vorlage,
        id: neu,
        datum: heute(),
        firma: vorlage.firma ? `${vorlage.firma} (Kopie)` : "",
      },
      jetzt,
    );

    return neu;
  }

  /** Die eine Stelle, an der eine Bewerbung entsteht — für Anlegen und Kopieren. */
  private einfuegen(b: Bewerbung, jetzt: string): void {
    db()
      .prepare(
        `INSERT INTO bewerbung (
           id, profile_id, sprache, firma, position, anrede, ansprechpartner, datum,
           logo, foto_deckblatt, foto_abschluss, unterschrift,
           schrift, signatur_schrift,
           name, name_fett, deckblatt_zeile, akzentfarbe, kopfzeilen_farbe, fusszeilen_farbe,
           abschluss_seitenfarbe, abschluss_schriftfarbe,
           anschreiben, anschreiben_betreff, anschreiben_gruss,
           abschluss_titel, abschluss_absaetze,
           stationen, ausbildung,
           stellenanzeige_text, stellenanzeige_quelle, stellenanzeige_url,
           stellenanzeige_referenz, stellenanzeige_arbeitsort, stellenanzeige_frist,
           stellenanzeige_verguetung, stellenanzeige_arbeitszeit,
           stellenanzeige_kontakt, stellenanzeige_telefon, stellenanzeige_email,
           stellenanzeige_notizen,
           zuschnitt_deckblatt, zuschnitt_abschluss,
           erstellt_am, geaendert_am
         ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,
                   ?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        b.id,
        b.profileId,
        b.sprache,
        b.firma,
        b.position,
        b.ansprechpartner?.anrede ?? null,
        b.ansprechpartner?.name ?? null,
        b.datum,
        b.logo ?? null,
        b.fotoDeckblatt ?? null,
        b.fotoAbschluss ?? null,
        b.unterschrift ?? null,
        schrift(b.schrift).id,
        signaturSchrift(b.signaturSchrift).id,
        b.name,
        b.nameFett ? 1 : 0,
        b.deckblattZeile,
        b.akzentfarbe,
        b.kopfzeilenfarbe,
        b.fusszeilenfarbe,
        b.abschlussSeitenfarbe,
        b.abschlussSchriftfarbe,
        JSON.stringify(b.anschreibenAbsaetze),
        b.anschreibenBetreff ?? null,
        b.anschreibenGruss ?? null,
        b.abschlussTitel ?? null,
        b.abschlussAbsaetze === undefined
          ? null
          : JSON.stringify(b.abschlussAbsaetze),
        JSON.stringify(b.stationen),
        JSON.stringify(b.ausbildung),
        ...anzeigenWerte(b),
        JSON.stringify(zuschnitt(b.zuschnittDeckblatt)),
        JSON.stringify(zuschnitt(b.zuschnittAbschluss)),
        jetzt,
        jetzt,
      );
  }

  async sichern(b: Bewerbung): Promise<void> {
    db()
      .prepare(
        `UPDATE bewerbung SET
           sprache = ?, firma = ?, position = ?, anrede = ?, ansprechpartner = ?,
           datum = ?, logo = ?, foto_deckblatt = ?, foto_abschluss = ?,
           unterschrift = ?, schrift = ?, signatur_schrift = ?,
           name = ?, name_fett = ?, deckblatt_zeile = ?, akzentfarbe = ?, kopfzeilen_farbe = ?,
           fusszeilen_farbe = ?, abschluss_seitenfarbe = ?, abschluss_schriftfarbe = ?,
           anschreiben = ?, anschreiben_betreff = ?, anschreiben_gruss = ?,
           abschluss_titel = ?,
           abschluss_absaetze = ?, stationen = ?, ausbildung = ?,
           stellenanzeige_text = ?, stellenanzeige_quelle = ?, stellenanzeige_url = ?,
           stellenanzeige_referenz = ?, stellenanzeige_arbeitsort = ?,
           stellenanzeige_frist = ?, stellenanzeige_verguetung = ?,
           stellenanzeige_arbeitszeit = ?, stellenanzeige_kontakt = ?,
           stellenanzeige_telefon = ?, stellenanzeige_email = ?,
           stellenanzeige_notizen = ?,
           zuschnitt_deckblatt = ?, zuschnitt_abschluss = ?,
           geaendert_am = ?
         WHERE id = ?`,
      )
      .run(
        b.sprache,
        b.firma,
        b.position,
        b.ansprechpartner?.anrede ?? null,
        b.ansprechpartner?.name ?? null,
        b.datum,
        b.logo ?? null,
        b.fotoDeckblatt ?? null,
        b.fotoAbschluss ?? null,
        b.unterschrift ?? null,
        schrift(b.schrift).id,
        signaturSchrift(b.signaturSchrift).id,
        b.name,
        b.nameFett ? 1 : 0,
        b.deckblattZeile,
        b.akzentfarbe,
        b.kopfzeilenfarbe,
        b.fusszeilenfarbe,
        b.abschlussSeitenfarbe,
        b.abschlussSchriftfarbe,
        JSON.stringify(b.anschreibenAbsaetze),
        b.anschreibenBetreff ?? null,
        b.anschreibenGruss ?? null,
        b.abschlussTitel ?? null,
        b.abschlussAbsaetze === undefined
          ? null
          : JSON.stringify(b.abschlussAbsaetze),
        JSON.stringify(b.stationen),
        JSON.stringify(b.ausbildung),
        ...anzeigenWerte(b),
        JSON.stringify(zuschnitt(b.zuschnittDeckblatt)),
        JSON.stringify(zuschnitt(b.zuschnittAbschluss)),
        new Date().toISOString(),
        b.id,
      );
  }

  async loeschen(id: string): Promise<void> {
    db().prepare("DELETE FROM bewerbung WHERE id = ?").run(id);
  }

  /**
   * Nimmt ein hochgeladenes Bild in die Bibliothek auf. Der Name wird entschärft
   * und bei Namensgleichheit durchnummeriert — ein Upload darf nie ein Bild
   * überschreiben, das eine ältere Bewerbung noch benutzt.
   */
  async bildAufnehmen(name: string, inhalt: Uint8Array): Promise<string> {
    const endung = path.extname(name).toLowerCase();
    if (!/^\.(png|jpe?g|webp)$/.test(endung)) {
      throw new Error(`${endung || "Datei"} ist kein unterstütztes Bildformat.`);
    }

    const rumpf =
      path
        .basename(name, path.extname(name))
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "bild";

    await mkdir(BILDER, { recursive: true });
    const vorhanden = new Set(await readdir(BILDER));
    let datei = `${rumpf}${endung}`;
    for (let n = 2; vorhanden.has(datei); n++) datei = `${rumpf}-${n}${endung}`;

    await writeFile(path.join(BILDER, datei), inhalt);
    return datei;
  }
}

/**
 * Die Spaltenwerte der Stellenablage, in der Reihenfolge der Spaltenliste.
 *
 * Eine Stelle für beide Anweisungen — sonst gerät die Reihenfolge zwischen
 * `INSERT` und `UPDATE` auseinander, und das fällt erst auf, wenn die
 * Bewerbungsfrist in der Vergütung steht.
 */
function anzeigenWerte(b: Bewerbung): (string | null)[] {
  const a = b.stellenanzeige;
  return [
    a.text,
    a.quelle,
    a.url,
    a.referenz,
    a.arbeitsort,
    a.frist,
    a.verguetung,
    a.arbeitszeit,
    a.kontakt,
    a.telefon,
    a.email,
    a.notizen,
  ].map((wert) => wert ?? null);
}

/**
 * Das heutige Datum in Ortszeit, als `JJJJ-MM-TT`.
 *
 * Nicht `toISOString().slice(0, 10)`: das ist UTC. In deutscher Sommerzeit
 * bekam damit jede Bewerbung, die nach 22 Uhr entsteht, das Datum von gestern —
 * und dieses Datum steht im Dokument. Die Zeitstempel `erstellt_am` und
 * `geaendert_am` bleiben bewusst UTC: die sollen sortierbar und eindeutig sein,
 * nicht ortsgebunden.
 */
function heute(): string {
  const jetzt = new Date();
  const zweistellig = (zahl: number) => String(zahl).padStart(2, "0");
  return `${jetzt.getFullYear()}-${zweistellig(jetzt.getMonth() + 1)}-${zweistellig(jetzt.getDate())}`;
}

/** Kurze, sortierbare Kennung: Zeitstempel plus Zufall. */
function kennung(): string {
  const zeit = Date.now().toString(36);
  const zufall = Math.random().toString(36).slice(2, 7);
  return `${zeit}-${zufall}`;
}

export const speicher: Speicher = new SqliteSpeicher();
