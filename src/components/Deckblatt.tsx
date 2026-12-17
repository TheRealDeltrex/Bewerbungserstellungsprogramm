// 01 Deckblatt — ein Layout, kein Umschalter. Austauschbar sind Jobbezeichnung,
// Foto und Firmenlogo.

import type { Bewerbung } from "@/domain/bewerbung";
import { fusszeile, vollerName, type Profil } from "@/domain/profile";
import { dokumentName } from "@/domain/bewerbung";
import { bildPfad } from "@/components/bildpfad";
import { Bild } from "@/components/Bild";
import { lesbareSchrift } from "@/domain/farbe";

export function Deckblatt({ profil, bewerbung }: { profil: Profil; bewerbung: Bewerbung }) {
  const name = dokumentName(bewerbung, vollerName(profil));

  return (
    <div className="sheet mappe">
      <div className="band-kopf" style={{ background: bewerbung.kopfzeilenfarbe }}>
        {bewerbung.logo ? (
          <img alt={bewerbung.firma} src={bildPfad(bewerbung.logo)} />
        ) : null}
      </div>

      <div className={bewerbung.fotoDeckblatt ? "cover" : "cover ohne-foto"}>
        <div className="cover-titel">
          {/* Frei änderbar, nur vorbelegt. Leer heißt: Zeile entfällt. */}
          {bewerbung.deckblattZeile ? (
            <p className="cover-eyebrow">{bewerbung.deckblattZeile}</p>
          ) : null}
          <p className="cover-job">{bewerbung.position}</p>
        </div>

        {bewerbung.fotoDeckblatt ? (
          <Bild
            klasse="cover-foto"
            datei={bewerbung.fotoDeckblatt}
            alt={name}
            ausschnitt={bewerbung.zuschnittDeckblatt}
          />
        ) : null}

        <p className={`cover-name${bewerbung.nameFett ? " fett" : ""}`}>{name}</p>
      </div>

      {/* Die Kontaktzeile steht als letztes Element der Seite — beim Auslesen
          landet sie damit am Ende und nicht mitten im Text. */}
      <div
        className="band-fuss footer"
        style={{
          background: bewerbung.fusszeilenfarbe,
          color: lesbareSchrift(bewerbung.fusszeilenfarbe),
        }}
      >
        {fusszeile(profil)}
      </div>
    </div>
  );
}
