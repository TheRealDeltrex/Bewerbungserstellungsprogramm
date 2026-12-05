// 02 Anschreiben — Kopf- und Fußzeile identisch zum Deckblatt, der Fließtext
// uneingeschränkt editierbar. Vorbelegt mit dem Standardwortlaut aus dem Profil.

import type { Bewerbung } from "@/domain/bewerbung";
import { anrede, betreff, fuelle, dokumentName } from "@/domain/bewerbung";
import { vollerName, type Profil } from "@/domain/profile";
import { bildPfad } from "@/components/bildpfad";
import { lesbareSchrift } from "@/domain/farbe";

export function Anschreiben({
  profil,
  bewerbung,
}: {
  profil: Profil;
  bewerbung: Bewerbung;
}) {
  const vorlage = profil.coverLetterDefault[bewerbung.sprache];
  const name = dokumentName(bewerbung, vollerName(profil));
  // Ein nicht gefüllter Platzhalter darf keine leere Zeile hinterlassen — im
  // fertigen Brief fällt so eine Lücke sofort auf.
  const absaetze = bewerbung.anschreibenAbsaetze
    .map((absatz) => fuelle(absatz, { POSITION: bewerbung.position, EIGENER_TEXT: "" }))
    .filter((absatz) => absatz.trim().length > 0);

  // Grußformel: der eingetragene Wortlaut, sonst der aus dem Profil. Ein leerer
  // Eintrag ist eine Entscheidung und lässt die Zeile weg — deshalb `??` statt
  // `||`, sonst käme die Vorlage zurück, sobald man das Feld leert.
  const gruss = (bewerbung.anschreibenGruss ?? vorlage.closing).trim();

  return (
    <div className="sheet mappe">
      <div className="band-kopf" style={{ background: bewerbung.kopfzeilenfarbe }}>
        {bewerbung.logo ? (
          <img alt={bewerbung.firma} src={bildPfad(bewerbung.logo)} />
        ) : null}
      </div>

      <div className="brief">
        {/* Vorbelegt mit derselben Zeile wie auf dem Deckblatt, überschreibbar. */}
        {betreff(bewerbung) ? (
          <p className="brief-betreff">{betreff(bewerbung)}</p>
        ) : null}

        <p>{anrede(bewerbung, vorlage.salutationFallback)}</p>

        {absaetze.map((absatz, i) => (
          <p key={i}>{absatz}</p>
        ))}

        {gruss ? <p>{gruss}</p> : null}

        {/* Der Unterschriftenzug ist ein Bild und wird darum nicht gelesen —
            der Name steht als Text darunter. Fehlt das Bild, bleibt der Name. */}
        {bewerbung.unterschrift ? (
          <img
            className="brief-unterschrift"
            alt={`Unterschrift ${name}`}
            src={bildPfad(bewerbung.unterschrift)}
          />
        ) : null}

        <p>{name}</p>
      </div>

      <div
        className="band-fuss footer"
        style={{
          background: bewerbung.fusszeilenfarbe,
          color: lesbareSchrift(bewerbung.fusszeilenfarbe),
        }}
      >
        {profil.profile.footerLine}
      </div>
    </div>
  );
}
