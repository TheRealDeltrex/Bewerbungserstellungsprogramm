// 04 Abschlussseite — dunkler Vollton mit eigener Seiten- und Schriftfarbe,
// rundes Foto, Name in Schreibschrift als Text (nicht als Bild).

import type { Bewerbung } from "@/domain/bewerbung";
import { fuelle, dokumentName } from "@/domain/bewerbung";
import { vollerName, type Profil } from "@/domain/profile";
import { Bild } from "@/components/Bild";
import { signaturSchrift } from "@/domain/schriften";

export function Abschlussseite({
  profil,
  bewerbung,
}: {
  profil: Profil;
  bewerbung: Bewerbung;
}) {
  const vorlage = profil.closingPageDefault[bewerbung.sprache];
  const signatur = signaturSchrift(bewerbung.signaturSchrift);
  const name = dokumentName(bewerbung, vollerName(profil));
  // Wortlaut der Bewerbung, sonst der aus dem Profil. Wie bei der Grußformel
  // ist „leer" eine gültige Antwort und keine Aufforderung, die Vorlage zu
  // nehmen — darum `??`.
  const titel = bewerbung.abschlussTitel ?? vorlage.headline;
  const absaetze = (bewerbung.abschlussAbsaetze ?? vorlage.paragraphs)
    .map((absatz) => fuelle(absatz, { TELEFON: profil.profile.phone }))
    .filter((absatz) => absatz.trim().length > 0);

  return (
    <div
      className="sheet abschluss"
      style={{
        background: bewerbung.abschlussSeitenfarbe,
        color: bewerbung.abschlussSchriftfarbe,
      }}
    >
      {bewerbung.fotoAbschluss ? (
        <Bild
          klasse="abschluss-foto"
          datei={bewerbung.fotoAbschluss}
          alt={name}
          ausschnitt={bewerbung.zuschnittAbschluss}
        />
      ) : null}

      {titel ? <h1 className="abschluss-titel">{titel}</h1> : null}

      <div className="abschluss-text">
        {absaetze.map((absatz, i) => (
          <p key={i}>{hervorgehobeneNummer(absatz, profil.profile.phone)}</p>
        ))}
      </div>

      {/* Der Namenszug bleibt Text, auch in Schreibschrift — ein Bild trägt für
          ein auslesendes System nichts bei. Grad und Familie kommen aus der
          gewählten Schrift, die Schriften laufen sehr unterschiedlich groß. */}
      <p
        className="abschluss-signatur"
        style={{
          fontFamily: `"${signatur.name}", cursive`,
          fontSize: `${signatur.groesse}pt`,
        }}
      >
        {name}
      </p>
    </div>
  );
}

// Die Telefonnummer ist die einzige Handlungsaufforderung der Seite und in der
// Vorlage halbfett gesetzt. Sie bleibt dabei durchgehender Text — kein Bild,
// keine zerrissene Zeile.
function hervorgehobeneNummer(absatz: string, telefon: string) {
  const stelle = absatz.indexOf(telefon);
  if (stelle < 0) return absatz;
  return (
    <>
      {absatz.slice(0, stelle)}
      <strong>{telefon}</strong>
      {absatz.slice(stelle + telefon.length)}
    </>
  );
}
