// Liest ein Profil in jeder bekannten Fassung und liefert die aktuelle.
//
// Fassung 1 hatte einen fest verdrahteten Lebenslauf (Werdegang, Ausbildung,
// Familienzeit, Kenntnisse) mit zweisprachigen Feldern. Fassung 2 kennt nur
// noch frei anlegbare Abschnitte. Umgewandelt wird verlustfrei, soweit der
// Lebenslauf es zeigte: die deutschen Wortlaute werden übernommen, die
// englischen fallen weg.
//
// Fehlende Felder werden aufgefüllt — ein von Hand bearbeitetes Profil soll
// das Programm nicht zum Absturz bringen.

import {
  PROFIL_SCHEMA,
  neueKennung,
  type Eintrag,
  type LebenslaufAbschnitt,
  type Person,
  type Profil,
  type Zeile,
} from "@/domain/profile";

type Roh = Record<string, unknown>;

const s = (wert: unknown): string => (typeof wert === "string" ? wert : "");
const b = (wert: unknown): boolean => wert === true;
const liste = (wert: unknown): unknown[] => (Array.isArray(wert) ? wert : []);
const obj = (wert: unknown): Roh =>
  wert && typeof wert === "object" && !Array.isArray(wert) ? (wert as Roh) : {};
/** Zweisprachiges Feld der Fassung 1 → deutscher Wortlaut. */
const de = (wert: unknown): string => (typeof wert === "string" ? wert : s(obj(wert).de));

export function profilLesen(roh: unknown): Profil {
  const daten = obj(roh);
  if (daten.schemaVersion === PROFIL_SCHEMA) return normalisiere(daten);
  return ausFassung1(daten);
}

// ---------------------------------------------------------------------------
// Aktuelle Fassung: nur auffüllen

function normalisiere(d: Roh): Profil {
  const person = obj(d.person);
  const vorlagen = obj(d.vorlagen);
  const brief = obj(vorlagen.anschreiben);
  const abschluss = obj(vorlagen.abschluss);

  return {
    schemaVersion: PROFIL_SCHEMA,
    id: s(d.id) || "standard",
    person: {
      vorname: s(person.vorname),
      nachname: s(person.nachname),
      berufsbezeichnung: s(person.berufsbezeichnung),
      titelzusatz: s(person.titelzusatz),
      geburtsdatum: s(person.geburtsdatum),
      geburtsort: s(person.geburtsort),
      strasse: s(person.strasse),
      plz: s(person.plz),
      ort: s(person.ort),
      telefon: s(person.telefon),
      email: s(person.email),
      verweise: liste(person.verweise).map((v) => ({
        beschriftung: s(obj(v).beschriftung),
        url: s(obj(v).url),
      })),
      fusszeile: s(person.fusszeile),
    },
    lebenslauf: liste(d.lebenslauf).map((roh) => {
      const a = obj(roh);
      const art = a.art === "liste" || a.art === "persoenlich" ? a.art : "eintraege";
      return {
        id: s(a.id) || neueKennung("a"),
        titel: s(a.titel),
        art,
        optional: art === "eintraege" && b(a.optional),
        band: a.band === undefined ? art === "eintraege" : b(a.band),
        eintraege: liste(a.eintraege).map((e) => eintrag(obj(e))),
        zeilen: liste(a.zeilen).map((z) => ({
          id: s(obj(z).id) || neueKennung("z"),
          beschriftung: s(obj(z).beschriftung),
          wert: s(obj(z).wert),
        })),
      };
    }),
    vorlagen: {
      anschreiben: {
        anrede: s(brief.anrede) || "Sehr geehrte Damen und Herren,",
        absaetze: liste(brief.absaetze).map(s),
        gruss: s(brief.gruss),
      },
      abschluss: {
        titel: s(abschluss.titel),
        absaetze: liste(abschluss.absaetze).map(s),
      },
    },
  };
}

function eintrag(e: Roh): Eintrag {
  return {
    id: s(e.id) || neueKennung("e"),
    zeitraum: s(e.zeitraum),
    titel: s(e.titel),
    organisation: s(e.organisation),
    ort: s(e.ort),
    zusatz: s(e.zusatz),
    logo: s(e.logo),
    punkte: liste(e.punkte).map(s).filter((p) => p.trim()),
    notiz: s(e.notiz),
    notizVorn: b(e.notizVorn),
  };
}

// ---------------------------------------------------------------------------
// Fassung 1 → 2

/** „10/2024 - 12/2024" → „10/2024 – 12/2024"; ein einzelner Monat nur einmal. */
function strich(zeitraum: string): string {
  const [von, bis] = zeitraum.split(" - ");
  if (bis && von === bis) return von;
  return zeitraum.replace(" - ", " – ");
}

function ausFassung1(d: Roh): Profil {
  const p = obj(d.profile);
  const adresse = obj(p.address);
  const person: Person = {
    vorname: s(p.firstName),
    nachname: s(p.lastName),
    berufsbezeichnung: de(p.headline),
    titelzusatz: s(p.degreeSuffix),
    geburtsdatum: s(p.birthDate),
    geburtsort: s(p.birthPlace),
    strasse: s(adresse.street),
    plz: s(adresse.postalCode),
    ort: s(adresse.city),
    telefon: s(p.phone),
    email: s(p.email),
    verweise: liste(p.links)
      .map(obj)
      .map((l) => ({
        beschriftung: s(l.label).replace(" Profil", ""),
        url: s(l.url),
      })),
    fusszeile: s(p.footerLine),
  };

  const lebenslauf: LebenslaufAbschnitt[] = [
    {
      id: "persoenliche-daten",
      titel: "Persönliche Daten",
      art: "persoenlich",
      band: false,
      eintraege: [],
      zeilen: [],
    },
    {
      id: "werdegang",
      titel: "Beruflicher Werdegang",
      art: "eintraege",
      band: true,
      eintraege: [...familienzeit(d), ...liste(d.experience).map((x) => station(obj(x)))],
      zeilen: [],
    },
    {
      id: "qualifikation",
      titel: "Qualifikation",
      art: "eintraege",
      band: false,
      eintraege: ausbildung(liste(d.education).map(obj)),
      zeilen: [],
    },
    {
      id: "kenntnisse",
      titel: "Kenntnisse",
      art: "liste",
      band: false,
      eintraege: [],
      zeilen: kenntnisse(obj(d.skills), p),
    },
  ];

  const brief = obj(obj(d.coverLetterDefault).de);
  const abschluss = obj(obj(d.closingPageDefault).de);

  return {
    schemaVersion: PROFIL_SCHEMA,
    id: s(p.id) || "standard",
    person,
    lebenslauf,
    vorlagen: {
      anschreiben: {
        anrede: s(brief.salutationFallback) || "Sehr geehrte Damen und Herren,",
        absaetze: liste(brief.paragraphs).map(s),
        gruss: s(brief.closing),
      },
      abschluss: {
        titel: s(abschluss.headline),
        absaetze: liste(abschluss.paragraphs).map(s),
      },
    },
  };
}

function station(x: Roh): Eintrag {
  return {
    id: s(x.id) || neueKennung("e"),
    zeitraum: strich(s(x.period)),
    titel: de(x.role),
    organisation: s(x.organization),
    ort: s(x.location),
    zusatz: "",
    logo: s(x.logo).split(/[\\/]/).pop() ?? "",
    punkte: liste(x.bullets).map(de).filter((t) => t.trim()),
    notiz: de(x.note),
    notizVorn: b(x.noteBefore),
  };
}

/** Die Familienzeit war eine errechnete Station; jetzt ist sie ein Eintrag. */
function familienzeit(d: Roh): Eintrag[] {
  const pausen = liste(d.careerBreaks).map(obj);
  if (pausen.length === 0) return [];
  const von = pausen.map((x) => s(x.from)).sort()[0];
  const bis = pausen.map((x) => s(x.to)).sort().at(-1) ?? "";
  const monat = (iso: string) => {
    const [jahr, m] = iso.split("-");
    return jahr && m ? `${m}/${jahr}` : iso;
  };
  return [
    {
      id: "familienzeit",
      zeitraum: s(d.careerBreakPeriod) || `${monat(von)} – ${monat(bis)}`,
      titel: de(d.careerBreakTitle) || "Familienzeit",
      organisation: de(d.careerBreakSubtitle) || "Elternzeit",
      ort: "",
      zusatz: "",
      logo: "",
      punkte: [],
      notiz: de(d.careerBreakNote),
      notizVorn: false,
    },
  ];
}

/**
 * Ausbildung: Abschlussarbeiten (`kind`) waren eigene Datensätze und standen
 * als Punkte unter ihrem Studium. Jetzt sind sie genau das — Punkte. Jede
 * Arbeit kommt unter das früheste Studium mit Abschluss, das nach ihr endet.
 */
function ausbildung(eintraege: Roh[]): Eintrag[] {
  const arbeiten = eintraege.filter((e) => e.kind);
  const stationen = eintraege.filter((e) => !e.kind);

  const ergebnis = stationen.map((e): Eintrag => {
    const hatAbschluss = Boolean(de(e.degree));
    const detail = de(e.detail);
    return {
      id: s(e.id) || neueKennung("e"),
      zeitraum: e.from ? strich(s(e.period)) : `Abschluss ${s(e.period)}`,
      titel: hatAbschluss && detail ? `${de(e.title)}, ${detail}` : de(e.title),
      organisation: s(e.organization),
      ort: hatAbschluss ? "" : s(e.location),
      // „Vier Wochen bei Alfatraining" → „Vier Wochen": der Anbieter steht daneben.
      zusatz: hatAbschluss
        ? de(e.degree)
        : detail.replace(new RegExp(`\\s+bei\\s+${s(e.organization)}$`, "i"), ""),
      logo: "",
      punkte: [],
      notiz: "",
      notizVorn: false,
    };
  });

  for (const arbeit of arbeiten) {
    const ende = s(arbeit.to);
    // Das früheste Studium, das nach der Arbeit endet — die Bachelorarbeit
    // gehört zum Bachelor, nicht zum späteren Master.
    let index = -1;
    stationen.forEach((st, i) => {
      if (!de(st.degree) || s(st.to) < ende) return;
      if (index < 0 || s(st.to) < s(stationen[index].to)) index = i;
    });
    if (index < 0) index = stationen.findIndex((st) => de(st.degree));
    const zeile = `${de(arbeit.kind)} ${strich(s(arbeit.period))}: ${de(arbeit.title)}`;
    if (index >= 0) ergebnis[index].punkte.push(zeile);
  }

  return ergebnis;
}

function kenntnisse(skills: Roh, p: Roh): Zeile[] {
  const punkt = (werte: string[]) => werte.filter(Boolean).join(" · ");
  const zeilen: Zeile[] = [];
  const add = (beschriftung: string, wert: string) => {
    if (wert.trim())
      zeilen.push({ id: neueKennung("z"), beschriftung, wert });
  };

  add(
    "Sprachen",
    punkt(
      liste(skills.languages)
        .map(obj)
        .map((l) => {
          const stufe = de(l.level);
          const cefr = s(l.cefr);
          return `${de(l.name)} (${cefr ? `${stufe}, ${cefr}` : stufe})`;
        }),
    ),
  );

  const it = liste(skills.it).map(obj);
  for (const gruppe of it.filter((g) => liste(g.items).length > 0)) {
    add(de(gruppe.group), punkt(liste(gruppe.items).map(de)));
  }
  add("Software", punkt(it.filter((g) => liste(g.items).length === 0).map((g) => de(g.group))));
  add("Fachlich", punkt(liste(skills.professional).map(de)));
  add("Persönlich", punkt(liste(skills.personal).map(de)));
  const fs = obj(p.licences);
  add("Führerschein", punkt((s(fs.deLong) || s(fs.de)).split(", ")));
  add("Interessen", punkt(liste(skills.interests).map(de)));
  return zeilen;
}
