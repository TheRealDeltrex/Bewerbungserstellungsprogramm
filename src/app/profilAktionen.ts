"use server";

// Server-Aktionen für das Profil: persönliche Daten, Lebenslauf-Abschnitte,
// Einträge, Listenzeilen und Textvorlagen.
//
// Jede Aktion liest das Profil, ändert genau eine Sache und schreibt es
// zurück. Was hier geändert wird, gilt für alle Bewerbungen.

import { revalidatePath } from "next/cache";
import { speicher } from "@/data/speicher";
import {
  leererAbschnitt,
  leererEintrag,
  neueKennung,
  MAX_PUNKTE,
  ABSCHNITTSARTEN,
  type Abschnittsart,
  type LebenslaufAbschnitt,
  type Profil,
} from "@/domain/profile";

const PROFIL_ID = "standard";

async function aendern(aenderung: (p: Profil) => void): Promise<void> {
  const profil = await speicher.profil(PROFIL_ID);
  aenderung(profil);
  await speicher.profilSichern(profil);
  // Das Profil steckt in jeder Seite, die eine Mappe zeigt.
  revalidatePath("/", "layout");
}

function t(formular: FormData, name: string): string {
  return String(formular.get(name) ?? "").trim();
}

function abschnitt(p: Profil, id: string): LebenslaufAbschnitt {
  const a = p.lebenslauf.find((x) => x.id === id);
  if (!a) throw new Error(`Abschnitt ${id} gibt es nicht.`);
  return a;
}

/** Verschiebt das Element mit der Kennung um einen Platz nach oben oder unten. */
function verschiebe<T extends { id: string }>(liste: T[], id: string, richtung: string): void {
  const i = liste.findIndex((x) => x.id === id);
  const j = richtung === "hoch" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= liste.length) return;
  [liste[i], liste[j]] = [liste[j], liste[i]];
}

/** Ein Absatz je Leerzeile. */
function absaetze(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((a) => a.trim())
    .filter(Boolean);
}

// ---------------------------------------------------------------------------
// Persönliche Daten

export async function personSichern(formular: FormData): Promise<void> {
  // Links kommen als Paare gleichnamiger Felder; leere Paare fallen weg.
  const beschriftungen = formular.getAll("verweisBeschriftung").map(String);
  const urls = formular.getAll("verweisUrl").map(String);
  const verweise = urls
    .map((url, i) => ({ beschriftung: (beschriftungen[i] ?? "").trim(), url: url.trim() }))
    .filter((v) => v.url);

  await aendern((p) => {
    p.person = {
      vorname: t(formular, "vorname"),
      nachname: t(formular, "nachname"),
      berufsbezeichnung: t(formular, "berufsbezeichnung"),
      titelzusatz: t(formular, "titelzusatz"),
      geburtsdatum: t(formular, "geburtsdatum"),
      geburtsort: t(formular, "geburtsort"),
      strasse: t(formular, "strasse"),
      plz: t(formular, "plz"),
      ort: t(formular, "ort"),
      telefon: t(formular, "telefon"),
      email: t(formular, "email"),
      verweise,
      fusszeile: t(formular, "fusszeile"),
    };
  });
}

// ---------------------------------------------------------------------------
// Abschnitte

export async function abschnittAnlegen(formular: FormData): Promise<void> {
  const artWert = t(formular, "art");
  const art: Abschnittsart =
    ABSCHNITTSARTEN.find((a) => a.id === artWert)?.id ?? "eintraege";
  const optional = artWert === "projekte";
  const titel = t(formular, "titel") || (optional ? "Eigenprojekte" : "Neuer Abschnitt");

  await aendern((p) => {
    const neu = leererAbschnitt(art, titel);
    if (optional) {
      neu.optional = true;
      neu.band = false;
    }
    // Ein neuer Abschnitt mit Einträgen bekommt gleich einen leeren Eintrag,
    // eine Liste eine leere Zeile — sonst sieht man nicht, wo man anfängt.
    if (art === "eintraege") neu.eintraege.push(leererEintrag());
    if (art === "liste") neu.zeilen.push({ id: neueKennung("z"), beschriftung: "", wert: "" });
    p.lebenslauf.push(neu);
  });
}

export async function abschnittSichern(formular: FormData): Promise<void> {
  await aendern((p) => {
    const a = abschnitt(p, t(formular, "abschnittId"));
    a.titel = t(formular, "titel");
    a.band = formular.get("band") === "ja";
  });
}

export async function abschnittVerschieben(formular: FormData): Promise<void> {
  await aendern((p) =>
    verschiebe(p.lebenslauf, t(formular, "abschnittId"), t(formular, "richtung")),
  );
}

export async function abschnittLoeschen(formular: FormData): Promise<void> {
  const id = t(formular, "abschnittId");
  await aendern((p) => {
    p.lebenslauf = p.lebenslauf.filter((a) => a.id !== id);
  });
}

// ---------------------------------------------------------------------------
// Einträge

export async function eintragAnlegen(formular: FormData): Promise<void> {
  await aendern((p) => {
    // Neue Einträge kommen nach oben: Lebensläufe stehen meist mit dem
    // jüngsten Eintrag zuerst.
    abschnitt(p, t(formular, "abschnittId")).eintraege.unshift(leererEintrag());
  });
}

export async function eintragSichern(formular: FormData): Promise<void> {
  const punkte = String(formular.get("punkte") ?? "")
    .split("\n")
    .map((z) => z.trim())
    .filter(Boolean)
    .slice(0, MAX_PUNKTE);

  await aendern((p) => {
    const a = abschnitt(p, t(formular, "abschnittId"));
    const e = a.eintraege.find((x) => x.id === t(formular, "eintragId"));
    if (!e) return;
    e.zeitraum = t(formular, "zeitraum");
    e.titel = t(formular, "titel");
    e.organisation = t(formular, "organisation");
    e.ort = t(formular, "ort");
    e.zusatz = t(formular, "zusatz");
    e.punkte = punkte;
    e.notiz = t(formular, "notiz");
    e.notizVorn = Boolean(e.notiz) && formular.get("notizVorn") === "ja";
  });
}

export async function eintragVerschieben(formular: FormData): Promise<void> {
  await aendern((p) =>
    verschiebe(
      abschnitt(p, t(formular, "abschnittId")).eintraege,
      t(formular, "eintragId"),
      t(formular, "richtung"),
    ),
  );
}

export async function eintragLoeschen(formular: FormData): Promise<void> {
  await aendern((p) => {
    const a = abschnitt(p, t(formular, "abschnittId"));
    a.eintraege = a.eintraege.filter((e) => e.id !== t(formular, "eintragId"));
  });
}

// ---------------------------------------------------------------------------
// Listen: alle Zeilen eines Abschnitts in einem Formular

export async function zeilenSichern(formular: FormData): Promise<void> {
  const ids = formular.getAll("zeileId").map(String);
  const beschriftungen = formular.getAll("beschriftung").map(String);
  const werte = formular.getAll("wert").map(String);

  await aendern((p) => {
    const a = abschnitt(p, t(formular, "abschnittId"));
    a.zeilen = ids
      .map((id, i) => ({
        id: id || neueKennung("z"),
        beschriftung: (beschriftungen[i] ?? "").trim(),
        wert: (werte[i] ?? "").trim(),
      }))
      // Eine geleerte Zeile ist eine gelöschte Zeile.
      .filter((z) => z.beschriftung || z.wert);
  });
}

export async function zeileAnlegen(formular: FormData): Promise<void> {
  await aendern((p) => {
    abschnitt(p, t(formular, "abschnittId")).zeilen.push({
      id: neueKennung("z"),
      beschriftung: "",
      wert: "",
    });
  });
}

export async function zeileVerschieben(formular: FormData): Promise<void> {
  await aendern((p) =>
    verschiebe(
      abschnitt(p, t(formular, "abschnittId")).zeilen,
      t(formular, "zeileId"),
      t(formular, "richtung"),
    ),
  );
}

// ---------------------------------------------------------------------------
// Textvorlagen für neue Bewerbungen

export async function vorlagenSichern(formular: FormData): Promise<void> {
  await aendern((p) => {
    p.vorlagen = {
      anschreiben: {
        anrede: t(formular, "anrede") || "Sehr geehrte Damen und Herren,",
        absaetze: absaetze(String(formular.get("anschreibenAbsaetze") ?? "")),
        gruss: t(formular, "gruss"),
      },
      abschluss: {
        titel: t(formular, "abschlussTitel"),
        absaetze: absaetze(String(formular.get("abschlussAbsaetze") ?? "")),
      },
    };
  });
}
