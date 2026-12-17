// 03 Lebenslauf — Layout A, aufgebaut aus den Abschnitten des Profils.
//
// Titel, Reihenfolge und Inhalt der Abschnitte kommen aus dem Profil und
// gelten für alle Bewerbungen. Eine Bewerbung kann Abschnitte, Einträge und
// Zeilen ausblenden, aber keinen Wortlaut ändern: der Lebenslauf ist ein
// Tatsachendokument und soll in jeder Mappe gleich lauten.
//
// Der Lebenslauf ist ein Stapel fester A4-Blätter — so viele, wie der Inhalt
// braucht. Welcher Block auf welches Blatt kommt, rechnet `Blattsatz` aus
// gemessenen Höhen aus.
//
// Was hier als „Block" hinausgeht, ist unteilbar: ein Eintrag mit seinen
// Punkten, eine Liste aus Beschriftung und Wert, die persönlichen Daten. Der
// Blattsatz setzt einen Block nie auseinander. Eine Liste ist ein einziger
// Block, weil das Raster ihre Spalten aneinander ausrichtet — über zwei
// Blätter verteilt liefe das auseinander.

import { ausgeblendeteKennungen, type Bewerbung } from "@/domain/bewerbung";
import {
  adresse,
  anzeigeUrl,
  fusszeile,
  geburtsangabe,
  vollerName,
  type Eintrag,
  type LebenslaufAbschnitt,
  type Profil,
} from "@/domain/profile";
import { schriftGroesse, schriftStapel, schriftZeilenabstand } from "@/domain/schriften";
import { bildPfad } from "@/components/bildpfad";
import { Blattsatz, type Abschnitt } from "@/components/Blattsatz";

export function Lebenslauf({ profil, bewerbung }: { profil: Profil; bewerbung: Bewerbung }) {
  const aus = ausgeblendeteKennungen(profil, bewerbung);
  const p = profil.person;

  const unterzeile = [p.berufsbezeichnung, p.titelzusatz].filter(Boolean).join(" ");
  const kopf = (
    <>
      <h1 className="name">{vollerName(profil)}</h1>
      {unterzeile ? <p className="subtitle">{unterzeile}</p> : null}
      <hr className="headrule" />
    </>
  );

  const abschnitte: Abschnitt[] = profil.lebenslauf
    .filter((a) => !aus.has(a.id))
    .map((a) => ({ titel: a.titel, bloecke: bloecke(a, profil, aus, !bewerbung.layout.ohne?.includes("stationslogos")) }))
    // Ein leerer Abschnitt hinterließe eine Überschrift ohne Inhalt.
    .filter((a) => a.bloecke.length > 0);

  // Der Blattsatz verteilt einmal und merkt sich das Ergebnis. Ändert sich der
  // Inhalt (Abschnitt ausgeblendet, Text geändert), muss neu gemessen werden —
  // sonst zeigt er Blätter für einen Inhalt, den es nicht mehr gibt. Der
  // Schlüssel aus dem Inhalt erzwingt genau das.
  const inhalt = JSON.stringify([profil.person, profil.lebenslauf, [...aus], bewerbung.layout, bewerbung.schrift]);

  return (
    <Blattsatz messStil={{
      fontFamily: schriftStapel(bewerbung.schrift),
      fontSize: schriftGroesse(bewerbung.schrift),
      lineHeight: schriftZeilenabstand(bewerbung.schrift),
    }} abstand={bewerbung.layout.abstand ?? "normal"} key={inhalt} kopf={kopf} abschnitte={abschnitte} fusszeile={fusszeile(profil)} />
  );
}

function bloecke(
  abschnitt: LebenslaufAbschnitt,
  profil: Profil,
  aus: Set<string>,
  logos: boolean,
): React.ReactNode[] {
  if (abschnitt.art === "persoenlich") {
    const daten = <PersoenlicheDaten key={abschnitt.id} profil={profil} />;
    return hatPersoenlicheDaten(profil) ? [daten] : [];
  }

  if (abschnitt.art === "liste") {
    const zeilen = abschnitt.zeilen.filter(
      (z) => !aus.has(z.id) && (z.beschriftung.trim() || z.wert.trim()),
    );
    if (zeilen.length === 0) return [];
    return [
      <dl className="kv" key={abschnitt.id}>
        {zeilen.map((z) => (
          <Paar key={z.id} beschriftung={z.beschriftung} wert={z.wert} />
        ))}
      </dl>,
    ];
  }

  return abschnitt.eintraege
    .filter((e) => !aus.has(e.id))
    .map((e) => <EintragsBlock key={e.id} eintrag={logos ? e : { ...e, logo: "" }} band={abschnitt.band} />);
}

function hatPersoenlicheDaten(profil: Profil): boolean {
  const p = profil.person;
  return Boolean(
    adresse(profil) || geburtsangabe(profil) || p.telefon || p.email ||
      p.verweise.some((v) => v.url),
  );
}

function PersoenlicheDaten({ profil }: { profil: Profil }) {
  const p = profil.person;
  return (
    <dl className="kv">
      <Paar beschriftung="Adresse" wert={adresse(profil)} />
      <Paar beschriftung="Geboren" wert={geburtsangabe(profil)} />
      <Paar beschriftung="Telefon" wert={p.telefon} />
      <Paar beschriftung="E-Mail" wert={p.email} />
      {p.verweise
        .filter((v) => v.url.trim())
        .map((v) => (
          <Paar key={v.url} beschriftung={v.beschriftung || "Web"}>
            {/* Sichtbar ist die Adresse selbst — ein auslesendes System
                bekommt sie auch dann, wenn es die Verknüpfung ignoriert. */}
            <a href={v.url}>{anzeigeUrl(v.url)}</a>
          </Paar>
        ))}
    </dl>
  );
}

/** Beschriftung und Wert müssen direkte Kinder der `dl` bleiben. Leeres fällt weg. */
function Paar({
  beschriftung,
  wert,
  children,
}: {
  beschriftung: string;
  wert?: string;
  children?: React.ReactNode;
}) {
  if (!children && !wert?.trim()) return null;
  return (
    <>
      <dt>{beschriftung}</dt>
      <dd>{children ?? wert}</dd>
    </>
  );
}

function EintragsBlock({ eintrag: e, band }: { eintrag: Eintrag; band: boolean }) {
  const herkunft = [e.organisation, e.ort].filter((t) => t.trim()).join(", ");
  const zweiteZeile = [herkunft, e.zusatz.trim()].filter(Boolean).join(" — ");

  const kopf = (
    <div className="entry-head">
      <span className="entry-period">{e.zeitraum}</span>
      <span>
        <span className="entry-role">{e.titel}</span>
        {zweiteZeile ? (
          <>
            <br />
            <span className="entry-org">{zweiteZeile}</span>
          </>
        ) : null}
      </span>
      {e.logo ? (
        <img className="entry-logo" alt={e.organisation} src={bildPfad(e.logo)} />
      ) : (
        <span />
      )}
    </div>
  );

  const notiz = e.notiz.trim() ? <p className="entry-note">{e.notiz}</p> : null;

  return (
    <div className="entry">
      {band ? <div className="entry-band">{kopf}</div> : kopf}

      {/* Die Notiz steht im Regelfall unter den Punkten — als Nachbemerkung.
          `notizVorn` stellt sie davor. Die Lesereihenfolge folgt dabei der
          Anzeige: umsortiert wird das Markup, nicht die Darstellung. */}
      {e.notizVorn ? notiz : null}

      {e.punkte.length > 0 ? (
        <ul className="bullets">
          {e.punkte.map((punkt, i) => (
            <li key={i}>{punkt}</li>
          ))}
        </ul>
      ) : null}

      {e.notizVorn ? null : notiz}
    </div>
  );
}
