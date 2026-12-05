// 03 Lebenslauf — Layout A. Feste Form, kein Umschalter.
//
// Auswahl und Reihenfolge der Stationen gehören zur Bewerbung; Benennung,
// Notiz, Punkte und Logo einer Station gehören zum Profil und gelten für alle
// Bewerbungen. Der Lebenslauf ist ein Tatsachendokument, an dem man im Gespräch
// festgenagelt wird, und er geht bei denselben Personaldienstleistern mehrfach
// ein — zwei Fassungen derselben Station wären dort ein Widerspruch. Deshalb
// wird der Wortlaut gepflegt, nicht je Bewerbung umgeschrieben.
//
// Der Lebenslauf ist ein Stapel fester A4-Blätter — so viele, wie der Inhalt
// braucht. Welcher Block auf welches Blatt kommt, rechnet `Blattsatz` aus
// gemessenen Höhen aus.
//
// Vorher lief der Satz als fließendes Dokument mit Chromiums eigenem Umbruch.
// Das hielt zwar jede Station am Stück, ließ dafür aber große Löcher am
// Seitenende und verlangte Sonderregeln (Fußzeile im `tfoot`, Kenntnisliste
// als Float statt als Raster, Satzspiegel über `@page`). Genau die machten den
// optischen Unterschied zum abgenommenen Entwurf A. Mit festen Blättern
// entfallen sie alle.
//
// Was hier als „Block" hinausgeht, ist unteilbar: eine Station mit ihren
// Punkten, ein Qualifikationseintrag, eine Kenntnisliste. Der Blattsatz setzt
// einen Block nie auseinander.

import type { Bewerbung } from "@/domain/bewerbung";
import {
  familienzeit,
  geburtsangabe,
  text,
  vollerName,
  type Ausbildung,
  type Profil,
  type Sprache,
  type Station,
} from "@/domain/profile";
import { bildPfad, bildDatei } from "@/components/bildpfad";
import { Blattsatz, type Abschnitt } from "@/components/Blattsatz";

export function Lebenslauf({ profil, bewerbung }: { profil: Profil; bewerbung: Bewerbung }) {
  const sprache = bewerbung.sprache;
  const gewaehlt = bewerbung.stationen
    .map((id) => profil.experience.find((s) => s.id === id))
    .filter((s): s is Station => Boolean(s));

  const kopf = (
    <>
      <h1 className="name">{vollerName(profil)}</h1>
      <p className="subtitle">
        {text(profil.profile.headline, sprache)} {profil.profile.degreeSuffix}
      </p>
      <hr className="headrule" />
    </>
  );

  // Jeder Block braucht einen stabilen Schlüssel: der Blattsatz baut die Liste
  // beim Verteilen neu auf, und ohne Schlüssel ordnet React die Blöcke einander
  // falsch zu. Die Stationen bekommen ihn aus ihrer Kennung, die Familienzeit
  // hat keine.
  const familienzeit = <Familienzeit key="familienzeit" profil={profil} sprache={sprache} />;

  const abschnitte: Abschnitt[] = [
    {
      titel: "Persönliche Daten",
      // Eine Beschriftung-Wert-Liste ist ein Block: das Raster richtet die
      // Spalten aneinander aus, und über zwei Blätter verteilt liefe das
      // auseinander.
      bloecke: [<PersoenlicheDaten key="daten" profil={profil} />],
    },
    {
      titel: "Beruflicher Werdegang",
      bloecke: [
        ...(profil.careerBreaks.length > 0 ? [familienzeit] : []),
        ...gewaehlt.map((station) => (
          <StationsBlock key={station.id} station={station} sprache={sprache} />
        )),
      ],
    },
    {
      titel: "Qualifikation",
      bloecke: qualifikationsBloecke(profil, bewerbung),
    },
    {
      titel: "Kenntnisse",
      bloecke: [<Kenntnisse key="kenntnisse" profil={profil} sprache={sprache} />],
    },
  ];

  return (
    <Blattsatz
      kopf={kopf}
      abschnitte={abschnitte}
      fusszeile={profil.profile.footerLine}
    />
  );
}

function PersoenlicheDaten({ profil }: { profil: Profil }) {
  const p = profil.profile;
  return (
    <dl className="kv">
        <dt>Adresse</dt>
        <dd>
          {p.address.street}, {p.address.postalCode} {p.address.city}
        </dd>

        <dt>Geboren</dt>
        <dd>{geburtsangabe(profil)}</dd>

        <dt>Telefon</dt>
        <dd>{p.phone}</dd>

        <dt>E-Mail</dt>
        <dd>{p.email}</dd>

        {p.links
          .filter((link) => link.url)
          .map((link) => (
            <Fragmentartig key={link.url}>
              <dt>{link.label.replace(" Profil", "")}</dt>
              <dd>
                {/* Sichtbar ist die Adresse selbst — ein auslesendes System
                    bekommt sie auch dann, wenn es die Verknüpfung ignoriert. */}
                <a href={link.url}>{link.display ?? link.url}</a>
              </dd>
            </Fragmentartig>
          ))}
    </dl>
  );
}

/** Beschriftung und Wert müssen direkte Kinder der `dl` bleiben. */
function Fragmentartig({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

// Die Familienzeit steht chronologisch als erste Station im Werdegang, in
// derselben Bandform wie alle anderen — dort sucht der Leser die Lücke, und ein
// auslesendes System bekommt sie als datierten Eintrag statt als Randnotiz.
function Familienzeit({ profil, sprache }: { profil: Profil; sprache: Sprache }) {
  if (profil.careerBreaks.length === 0) return null;
  const eintrag = familienzeit(profil, sprache);

  return (
    <div className="entry">
      <div className="entry-band">
        <div className="entry-head">
          <span className="entry-period">{eintrag.zeitraum}</span>
          <span>
            <span className="entry-role">{eintrag.titel}</span>
            <br />
            <span className="entry-org">{eintrag.beschreibung}</span>
          </span>
          <span />
        </div>
      </div>
      {eintrag.notiz.trim() ? (
        <p className="entry-note">{eintrag.notiz}</p>
      ) : null}
    </div>
  );
}

function StationsBlock({ station, sprache }: { station: Station; sprache: Sprache }) {
  const ort = station.location ? `, ${station.location}` : "";
  return (
    <div className="entry">
      <div className="entry-band">
        <div className="entry-head">
          <span className="entry-period">{strich(station.period)}</span>
          <span>
            <span className="entry-role">{text(station.role, sprache)}</span>
            <br />
            <span className="entry-org">
              {station.organization}
              {ort}
            </span>
          </span>
          {station.logo ? (
            <img
              className="entry-logo"
              alt={station.organization}
              src={bildPfad(bildDatei(station.logo))}
            />
          ) : (
            <span />
          )}
        </div>
      </div>

      {/* Die Notiz steht im Regelfall unter den Punkten — als Nachbemerkung.
          `noteBefore` stellt sie davor, wenn sie die Station einordnet statt
          die Punkte zu kommentieren. Die Lesereihenfolge folgt dabei der
          Anzeige: umsortiert wird das Markup, nicht die Darstellung. */}
      {station.note && station.noteBefore ? (
        <p className="entry-note">{text(station.note, sprache)}</p>
      ) : null}

      {station.bullets?.length ? (
        <ul className="bullets">
          {station.bullets.map((punkt, i) => (
            <li key={i}>{text(punkt, sprache)}</li>
          ))}
        </ul>
      ) : null}

      {station.note && !station.noteBefore ? (
        <p className="entry-note">{text(station.note, sprache)}</p>
      ) : null}
    </div>
  );
}

/** Je Qualifikation ein Block — jeder für sich unteilbar. */
function qualifikationsBloecke(profil: Profil, bewerbung: Bewerbung): React.ReactNode[] {
  const sprache = bewerbung.sprache;
  // Abschlussarbeiten hängen unter ihrem Studium, nicht als eigene Station.
  const arbeiten = profil.education.filter((e) => e.kind);
  const stationen = bewerbung.ausbildung
    .map((id) => profil.education.find((e) => e.id === id))
    .filter((e): e is Ausbildung => Boolean(e) && !e!.kind);

  return stationen.map((eintrag) => (
        <div className="entry" key={eintrag.id}>
          <div className="entry-head">
            <span className="entry-period">{zeitraum(eintrag)}</span>
            {/* Bei einem Studium beschreibt `detail` den Schwerpunkt und gehört
                an den Titel; bei einer Weiterbildung beschreibt es die Dauer
                und gehört in die Zeile mit Anbieter und Ort. */}
            <span>
              <span className="entry-role">
                {text(eintrag.title, sprache)}
                {eintrag.degree && eintrag.detail
                  ? `, ${text(eintrag.detail, sprache)}`
                  : ""}
              </span>
              <br />
              <span className="entry-org">
                {eintrag.organization}
                {!eintrag.degree && eintrag.location ? `, ${eintrag.location}` : ""}
                {eintrag.degree ? ` — ${text(eintrag.degree, sprache)}` : ""}
                {!eintrag.degree && eintrag.detail
                  ? ` — ${ohneAnbieter(text(eintrag.detail, sprache), eintrag.organization)}`
                  : ""}
              </span>
            </span>
            <span />
          </div>

          {arbeitenZu(arbeiten, eintrag).length > 0 ? (
            <ul className="bullets">
              {arbeitenZu(arbeiten, eintrag).map((arbeit) => (
                <li key={arbeit.id}>
                  {text(arbeit.kind!, sprache)} {strich(arbeit.period)}:{" "}
                  {text(arbeit.title, sprache)}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
  ));
}

/** Master- und Bachelorarbeit gehören unter den jeweiligen Abschluss. */
function arbeitenZu(arbeiten: Ausbildung[], studium: Ausbildung): Ausbildung[] {
  const zuordnung: Record<string, string[]> = {
    master: ["masterarbeit", "studienarbeit"],
    bachelor: ["bachelorarbeit"],
  };
  const ids = zuordnung[studium.id] ?? [];
  return ids
    .map((id) => arbeiten.find((a) => a.id === id))
    .filter((a): a is Ausbildung => Boolean(a));
}

function Kenntnisse({ profil, sprache }: { profil: Profil; sprache: Sprache }) {
  const s = profil.skills;
  const punkt = (werte: string[]) => werte.join(" · ");

  return (
    <dl className="kv">
        <dt>Sprachen</dt>
        <dd>
          {punkt(
            s.languages.map((sprachkenntnis) => {
              // Wortlaut wie im Datensatz — keine stille Umformulierung.
              const stufe = text(sprachkenntnis.level, sprache);
              return sprachkenntnis.cefr
                ? `${text(sprachkenntnis.name, sprache)} (${stufe}, ${sprachkenntnis.cefr})`
                : `${text(sprachkenntnis.name, sprache)} (${stufe})`;
            }),
          )}
        </dd>

        {s.it
          .filter((gruppe) => gruppe.items.length > 0)
          .map((gruppe) => (
            <Fragmentartig key={gruppe.group.de}>
              <dt>{text(gruppe.group, sprache)}</dt>
              <dd>{punkt(gruppe.items.map((i) => text(i, sprache)))}</dd>
            </Fragmentartig>
          ))}

        <dt>Software</dt>
        <dd>
          {punkt(
            s.it
              .filter((gruppe) => gruppe.items.length === 0)
              .map((gruppe) => text(gruppe.group, sprache)),
          )}
        </dd>

        <dt>Fachlich</dt>
        <dd>{punkt(s.professional.map((f) => text(f, sprache)))}</dd>

        <dt>Persönlich</dt>
        <dd>{punkt(s.personal.map((f) => text(f, sprache)))}</dd>

        <dt>Führerschein</dt>
        <dd>
          {punkt(
            (profil.profile.licences.deLong ?? profil.profile.licences.de).split(", "),
          )}
        </dd>

        <dt>Interessen</dt>
        <dd>{punkt(s.interests.map((i) => text(i, sprache)))}</dd>
    </dl>
  );
}

/** „10/2024 - 12/2024" → „10/2024 – 12/2024" (Halbgeviertstrich).
 *  Ein Zeitraum aus einem einzigen Monat wird nicht doppelt genannt. */
function strich(zeitraum: string): string {
  const [von, bis] = zeitraum.split(" - ");
  if (bis && von === bis) return von;
  return zeitraum.replace(" - ", " – ");
}

/** „Vier Wochen bei Alfatraining" → „Vier Wochen": der Anbieter steht daneben. */
function ohneAnbieter(detail: string, organisation: string): string {
  return detail.replace(new RegExp(`\\s+bei\\s+${organisation}$`, "i"), "");
}

function zeitraum(eintrag: Ausbildung): string {
  return eintrag.from ? strich(eintrag.period) : `Abschluss ${eintrag.period}`;
}

