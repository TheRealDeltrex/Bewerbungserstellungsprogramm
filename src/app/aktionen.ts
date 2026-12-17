"use server";

// Server-Aktionen: alles, was Bewerbungen anlegt, ändert oder löscht.
// Der Speicher bleibt die einzige Stelle, die weiß, wo die Daten liegen.

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { speicher } from "@/data/speicher";
import { ELEMENTE, optionaleKennungen, zuschnitt } from "@/domain/bewerbung";
import type { Bewerbung } from "@/domain/bewerbung";
import { schrift, signaturSchrift } from "@/domain/schriften";
import type { Sprache } from "@/domain/profile";
import { farbcode } from "@/domain/farbe";

export async function neueBewerbung(): Promise<void> {
  const id = await speicher.anlegen("standard");
  revalidatePath("/");
  redirect(`/bewerbung/${id}`);
}

/**
 * Kopiert eine Bewerbung und öffnet die Kopie zum Anpassen.
 *
 * Der Normalfall bei der nächsten Bewerbung: Farben, Schrift, Bilder und der
 * Anschreibentext stehen schon, geändert werden Firma, Position und ein paar
 * Sätze. Was genau die Kopie übernimmt und was sie bewusst ändert, steht im
 * Speicher — dort entsteht die Bewerbung.
 */
export async function bewerbungKopieren(formular: FormData): Promise<void> {
  const id = String(formular.get("id") ?? "");
  if (!id) return;
  const kopie = await speicher.duplizieren(id, formular.get("modus") === "gestaltung");
  revalidatePath("/");
  redirect(`/bewerbung/${kopie}`);
}

export async function bewerbungLoeschen(formular: FormData): Promise<void> {
  const id = String(formular.get("id") ?? "");
  if (id) await speicher.loeschen(id);
  revalidatePath("/");
  redirect("/");
}

/**
 * Speichert die Felder **eines** Reiters.
 *
 * Jeder Reiter schickt nur seine eigenen Felder mit und nennt sich in `bereich`.
 * Ohne diese Unterscheidung würde das Speichern auf dem Deckblatt-Reiter alles
 * leeren, was nur auf anderen Reitern im Formular steht — ein nicht gesendetes
 * Feld ist von einem geleerten Feld nicht zu unterscheiden.
 */
export async function bewerbungSichern(formular: FormData): Promise<void> {
  const id = String(formular.get("id") ?? "");
  const bereich = String(formular.get("bereich") ?? "");
  const vorher = await speicher.bewerbung(id);

  let geaendert: Bewerbung = vorher;

  if (bereich === "deckblatt") {
    geaendert = {
      ...vorher,
      firma: feld(formular, "firma") ?? "",
      position: feld(formular, "position") ?? "",
      datum: feld(formular, "datum") ?? vorher.datum,
      // Leer ist bei beiden eine gültige Antwort: kein Name heißt „der aus dem
      // Profil", keine Zeile heißt „Zeile entfällt".
      name: String(formular.get("name") ?? "").trim(),
      nameFett: formular.get("nameFett") === "ja",
      deckblattZeile: String(formular.get("deckblattZeile") ?? "").trim(),
      // Die Textschrift wird hier gewählt und gilt für die ganze Mappe.
      schrift: schrift(feld(formular, "schrift")).id,
      akzentfarbe: farbe(formular, "akzentfarbe") ?? vorher.akzentfarbe,
      kopfzeilenfarbe: farbe(formular, "kopfzeilenfarbe") ?? vorher.kopfzeilenfarbe,
      fusszeilenfarbe: farbe(formular, "fusszeilenfarbe") ?? vorher.fusszeilenfarbe,
    };
  }

  if (bereich === "anschreiben") {
    const name = feld(formular, "ansprechpartner");
    geaendert = {
      ...vorher,
      layout: { ...vorher.layout, ohneAnredeKomma: formular.has("ohneAnredeKomma") },
      ansprechpartner: name ? { anrede: feld(formular, "anrede"), name } : undefined,
      // Ein Absatz je Leerzeile — so schreibt man einen Brief, und so bleibt der
      // Text uneingeschränkt editierbar.
      // Leer heißt beim Betreff „wieder automatisch" — die Zeile aus
      // Deckblattzeile und Position. Deshalb hier `feld` statt `roh`.
      anschreibenBetreff: feld(formular, "anschreibenBetreff"),
      anschreibenAbsaetze: absaetze(feld(formular, "anschreiben") ?? ""),
      // Grußformel und Name stehen im Briefschluss über der Unterschrift.
      // `roh` statt `feld`: leer ist hier eine Entscheidung („Zeile entfällt")
      // und darf nicht als „nichts gesendet" durchgehen — sonst käme beim
      // nächsten Satz wieder die Vorlage.
      anschreibenGruss: roh(formular, "anschreibenGruss") ?? vorher.anschreibenGruss,
      name: roh(formular, "name") ?? vorher.name,
    };
  }

  if (bereich === "mappe") {
    const abstand = feld(formular, "abstand");
    const elemente = Object.keys(ELEMENTE) as (keyof typeof ELEMENTE)[];
    geaendert = {
      ...vorher,
      layout: {
        ...vorher.layout,
        abstand: abstand === "kompakt" || abstand === "luftig" ? abstand : "normal",
        ohne: elemente.filter((key) => !formular.has(key)),
      },
    };
  }

  if (bereich === "lebenslauf") {
    // Das Formular schickt alle angehakten Kennungen und in `alle` jede, die
    // es zeigt. Ausgeblendet ist, was gezeigt, aber nicht angehakt wurde.
    const sichtbar = new Set(formular.getAll("sichtbar").map(String));
    const profil = await speicher.profil(vorher.profileId);
    const auswahl = optionaleKennungen(profil).filter((id) => sichtbar.has(id));
    geaendert = {
      ...vorher,
      layout: { ...vorher.layout, auswahl },
      ausgeblendet: formular
        .getAll("alle")
        .map(String)
        .filter((kennung) => !sichtbar.has(kennung)),
    };
  }

  // Die Ablage zur ausgeschriebenen Stelle. Sie steht in keinem Dokument und
  // ändert an keiner Seite etwas — deshalb ein eigener Reiter hinter der
  // Abschlussseite und ein eigener Bereich hier.
  if (bereich === "stellenanzeige") {
    geaendert = {
      ...vorher,
      stellenanzeige: {
        text: feld(formular, "anzeigeText"),
        quelle: feld(formular, "anzeigeQuelle"),
        url: feld(formular, "anzeigeUrl"),
        referenz: feld(formular, "anzeigeReferenz"),
        arbeitsort: feld(formular, "anzeigeArbeitsort"),
        frist: feld(formular, "anzeigeFrist"),
        verguetung: feld(formular, "anzeigeVerguetung"),
        arbeitszeit: feld(formular, "anzeigeArbeitszeit"),
        kontakt: feld(formular, "anzeigeKontakt"),
        telefon: feld(formular, "anzeigeTelefon"),
        email: feld(formular, "anzeigeEmail"),
        notizen: feld(formular, "anzeigeNotizen"),
      },
    };
  }

  if (bereich === "abschluss") {
    geaendert = {
      ...vorher,
      abschlussSeitenfarbe:
        farbe(formular, "abschlussSeitenfarbe") ?? vorher.abschlussSeitenfarbe,
      abschlussSchriftfarbe:
        farbe(formular, "abschlussSchriftfarbe") ?? vorher.abschlussSchriftfarbe,
      signaturSchrift: signaturSchrift(feld(formular, "signaturSchrift")).id,
      abschlussTitel: roh(formular, "abschlussTitel") ?? vorher.abschlussTitel,
      abschlussAbsaetze:
        roh(formular, "abschlussAbsaetze") === undefined
          ? vorher.abschlussAbsaetze
          : absaetze(roh(formular, "abschlussAbsaetze") ?? ""),
    };
  }

  await speicher.sichern(geaendert);

  revalidatePath(`/bewerbung/${id}`);
  revalidatePath(`/mappe/${id}`);
  revalidatePath("/");
}

/**
 * Nimmt eine Datei von der Festplatte für einen Bildplatz an.
 *
 * Die Datei wird in `data/images` kopiert und sofort gesetzt. Kopiert wird, weil
 * das Dokument später reproduzierbar bleiben muss: ein Pfad auf die Festplatte
 * zeigt eines Tages ins Leere, das Bild in einer verschickten Mappe nicht.
 */
export async function bildHochladen(formular: FormData): Promise<void> {
  const id = String(formular.get("id") ?? "");
  const verwendung = String(formular.get("verwendung") ?? "");
  const stationId = String(formular.get("stationId") ?? "");
  const datei = formular.get("datei");

  if (!(datei instanceof File) || datei.size === 0) return;

  const name = await speicher.bildAufnehmen(
    datei.name,
    new Uint8Array(await datei.arrayBuffer()),
  );

  await setzeBild(id, verwendung, name, stationId);
}

/** Nimmt das Bild von einem Platz wieder herunter. Die Datei bleibt liegen. */
export async function bildEntfernen(formular: FormData): Promise<void> {
  const id = String(formular.get("id") ?? "");
  const verwendung = String(formular.get("verwendung") ?? "");
  const stationId = String(formular.get("stationId") ?? "");
  await setzeBild(id, verwendung, undefined, stationId);
}

/** Speichert den Ausschnitt eines Bildplatzes. */
export async function zuschnittSichern(formular: FormData): Promise<void> {
  const id = String(formular.get("id") ?? "");
  const verwendung = String(formular.get("verwendung") ?? "");
  const neu = zuschnitt({
    x: zahl(formular, "x"),
    y: zahl(formular, "y"),
    zoom: zahl(formular, "zoom"),
  });

  const bewerbung = await speicher.bewerbung(id);
  await speicher.sichern({
    ...bewerbung,
    ...(verwendung === "fotoDeckblatt" ? { zuschnittDeckblatt: neu } : {}),
    ...(verwendung === "fotoAbschluss" ? { zuschnittAbschluss: neu } : {}),
  });

  revalidatePath(`/bewerbung/${id}`);
  revalidatePath(`/mappe/${id}`);
}

async function setzeBild(
  id: string,
  verwendung: string,
  name: string | undefined,
  stationId = "",
): Promise<void> {
  // Die Logos im Lebenslauf gehören zum Profil, nicht zur Bewerbung — derselbe
  // Eintrag trägt in jeder Mappe dasselbe Logo. `stationId` ist hier
  // „Abschnitt/Eintrag".
  if (verwendung === "stationsLogo") {
    const [abschnittId, eintragId] = stationId.split("/");
    const profil = await speicher.profil("standard");
    const eintrag = profil.lebenslauf
      .find((a) => a.id === abschnittId)
      ?.eintraege.find((e) => e.id === eintragId);
    if (eintrag) {
      eintrag.logo = name ?? "";
      await speicher.profilSichern(profil);
    }
    revalidatePath("/", "layout");
    return;
  }

  const bewerbung = await speicher.bewerbung(id);
  await speicher.sichern({
    ...bewerbung,
    ...(verwendung === "logo" ? { logo: name } : {}),
    ...(verwendung === "fotoDeckblatt" ? { fotoDeckblatt: name } : {}),
    ...(verwendung === "fotoAbschluss" ? { fotoAbschluss: name } : {}),
    ...(verwendung === "unterschrift" ? { unterschrift: name } : {}),
  });

  revalidatePath(`/bewerbung/${id}`);
  revalidatePath(`/mappe/${id}`);
}

function zahl(formular: FormData, name: string): number | undefined {
  const wert = formular.get(name);
  if (wert === null) return undefined;
  const gelesen = Number(wert);
  return Number.isFinite(gelesen) ? gelesen : undefined;
}

/** Farbwert aus dem Formular, geprüft — Unsinn wird nicht gespeichert. */
function farbe(formular: FormData, name: string): string | undefined {
  return farbcode(feld(formular, name));
}

/**
 * Der Feldwert, so wie er kam — leer bleibt leer.
 *
 * `undefined` heißt hier ausschließlich „das Formular hat das Feld nicht
 * geschickt". `feld()` macht daraus dasselbe wie aus einer leeren Eingabe; das
 * ist bei Texten falsch, die man auch löschen können muss.
 */
function roh(formular: FormData, name: string): string | undefined {
  const wert = formular.get(name);
  return wert === null ? undefined : String(wert).trim();
}

function feld(formular: FormData, name: string): string | undefined {
  const wert = formular.get(name);
  if (wert === null) return undefined;
  const text = String(wert).trim();
  return text.length > 0 ? text : undefined;
}

// Nicht exportiert: in einer „use server"-Datei muss jeder Export eine
// asynchrone Aktion sein.
function absaetze(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((absatz) => absatz.trim())
    .filter((absatz) => absatz.length > 0);
}
