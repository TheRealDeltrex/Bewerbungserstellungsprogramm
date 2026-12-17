// Die vollständige Mappe in Reihenfolge. Dieselbe Komponente trägt die Vorschau
// im Browser und den Export — die Vorschau *ist* das Druckergebnis.

import type { Bewerbung } from "@/domain/bewerbung";
import type { Profil } from "@/domain/profile";
import { schriftStapel, schriftGroesse, schriftZeilenabstand } from "@/domain/schriften";
import { Deckblatt } from "@/components/Deckblatt";
import { Anschreiben } from "@/components/Anschreiben";
import { Lebenslauf } from "@/components/Lebenslauf";
import { Abschlussseite } from "@/components/Abschlussseite";

export type Abschnitt = "deckblatt" | "anschreiben" | "lebenslauf" | "abschluss";

export const ALLE_ABSCHNITTE: Abschnitt[] = [
  "deckblatt",
  "anschreiben",
  "lebenslauf",
  "abschluss",
];

/** Wie die Abschnitte heißen — für die Reiter im Editor und für Dateinamen. */
export const ABSCHNITT_TITEL: Record<Abschnitt, string> = {
  deckblatt: "Deckblatt",
  anschreiben: "Anschreiben",
  lebenslauf: "Lebenslauf",
  abschluss: "Abschlussseite",
};

export function mappenTeile(b: Bewerbung): Abschnitt[] {
  return ALLE_ABSCHNITTE.filter((id) =>
    id === "anschreiben" || id === "lebenslauf" || !b.layout.ohne?.includes(id),
  );
}

export function Mappe({
  profil: original,
  bewerbung: entwurf,
  abschnitte = mappenTeile(entwurf),
}: {
  profil: Profil;
  bewerbung: Bewerbung;
  abschnitte?: Abschnitt[];
}) {
  const ohne = new Set(entwurf.layout.ohne);
  // Nur die Anzeige ändern. Bilder und Profildaten bleiben erhalten.
  const bewerbung = {
    ...entwurf,
    logo: ohne.has("logo") ? undefined : entwurf.logo,
    fotoDeckblatt: ohne.has("fotoDeckblatt") ? undefined : entwurf.fotoDeckblatt,
    fotoAbschluss: ohne.has("fotoAbschluss") ? undefined : entwurf.fotoAbschluss,
  };
  const profil = {
    ...original,
    person: {
      ...original.person,
      ...(ohne.has("geburt") ? { geburtsdatum: "", geburtsort: "" } : {}),
      ...(ohne.has("links") ? { verweise: [] } : {}),
    },
  };
  return (
    // Überschriftenfarbe und Textschrift stehen als CSS-Variablen am
    // Wurzelelement: pro Bewerbung austauschbar, ohne dass eine Regel angefasst
    // wird.
    //
    // `font-family` muss hier zusätzlich gesetzt werden. `base.css` deklariert
    // sie auf `body`; eine Variable, die erst weiter unten im Baum definiert
    // wird, erreicht diese Deklaration nicht — die Blätter erbten sonst still
    // die Standardschrift. (Genau so ist es beim ersten Versuch passiert: alle
    // fünf Schriften ergaben dasselbe PDF.)
    <div
      style={
        {
          "--accent": bewerbung.akzentfarbe,
          "--schrift": schriftStapel(bewerbung.schrift),
          fontFamily: schriftStapel(bewerbung.schrift),
          // Ausgleichsfaktor der gewählten Schrift. Muss hier stehen, nicht nur
          // als Variable: die Grade im Lebenslauf sind Vielfache der geerbten
          // Größe, und geerbt wird von hier.
          fontSize: schriftGroesse(bewerbung.schrift),
          lineHeight: schriftZeilenabstand(bewerbung.schrift),
        } as React.CSSProperties
      }
    >
      {abschnitte.includes("deckblatt") && (
        <Deckblatt profil={profil} bewerbung={bewerbung} />
      )}
      {abschnitte.includes("anschreiben") && (
        <Anschreiben profil={profil} bewerbung={bewerbung} />
      )}
      {abschnitte.includes("lebenslauf") && (
        <Lebenslauf profil={profil} bewerbung={bewerbung} />
      )}
      {abschnitte.includes("abschluss") && (
        <Abschlussseite profil={profil} bewerbung={bewerbung} />
      )}
    </div>
  );
}
