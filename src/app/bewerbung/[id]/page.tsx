// Eine Bewerbung bearbeiten — je Seite ein Reiter, Einstellungen links, die
// Vorschau derselben Seite daneben.
//
// Man stellt etwas ein und sieht sofort, was es mit genau der Seite macht,
// an der man gerade arbeitet.
//
// Was auf welchem Reiter liegt, richtet sich danach, wo man die Wirkung sieht.
// Die Textschrift steht deshalb auf dem Deckblatt — sie gilt für die ganze
// Mappe, und das Deckblatt ist die erste Seite, auf der man sie sieht.

import Link from "next/link";
import { speicher, MAX_PUNKTE } from "@/data/speicher";
import {
  bewerbungSichern,
  bewerbungLoeschen,
  stationSichern,
  familienzeitSichern,
} from "@/app/aktionen";
import {
  auszeitZeitraum,
  familienzeit,
  text,
  vollerName,
  FAMILIENZEIT_BESCHREIBUNG,
  FAMILIENZEIT_TITEL,
} from "@/domain/profile";
import { betreff } from "@/domain/bewerbung";
import { bildDatei } from "@/components/bildpfad";
import { Bildplatz } from "@/app/bewerbung/[id]/Bildplatz";
import { Farbfeld } from "@/app/bewerbung/[id]/Farbfeld";
import { Unterpunkte } from "@/app/bewerbung/[id]/Unterpunkte";
import { SCHRIFTEN, SIGNATUR_SCHRIFTEN, schriftStapel } from "@/domain/schriften";
import {
  Mappe,
  ABSCHNITT_TITEL,
  ALLE_ABSCHNITTE,
  type Abschnitt,
} from "@/components/Mappe";

export const dynamic = "force-dynamic";

// Reihenfolge und Beschriftung der Dokumentseiten kommen aus der Mappe — die
// Abschnittsnamen stehen an einer Stelle, sonst heißt dieselbe Seite hier
// anders als im Dateinamen des Exports.
//
// Hinter den vier Dokumentseiten steht ein Reiter, der **keine** Seite ist: die
// Ablage zur ausgeschriebenen Stelle. Sie wird nie gedruckt, deshalb ist sie
// kein `Abschnitt` — sonst stünde sie im Export zur Wahl und im Dateinamen.
type ReiterId = Abschnitt | "stellenanzeige";

const REITER: { id: ReiterId; titel: string }[] = [
  ...ALLE_ABSCHNITTE.map((id) => ({ id: id as ReiterId, titel: ABSCHNITT_TITEL[id] })),
  { id: "stellenanzeige", titel: "Infos zur Stellenanzeige" },
];

export default async function BewerbungBearbeiten({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ seite?: string }>;
}) {
  const { id } = await params;
  const { seite } = await searchParams;

  const bewerbung = await speicher.bewerbung(id);
  const profil = await speicher.profil(bewerbung.profileId);
  const sprache = bewerbung.sprache;
  const profilName = vollerName(profil);
  const aktuell: ReiterId = REITER.find((r) => r.id === seite)?.id ?? "deckblatt";

  // Die Wortlaute aus dem Profil sind die Vorbelegung der Textfelder. Steht in
  // der Bewerbung nichts, zeigt das Feld den Vorlagentext — was drinsteht, ist
  // damit immer das, was auch im Dokument steht.
  const briefVorlage = profil.coverLetterDefault[sprache];
  const abschlussVorlage = profil.closingPageDefault[sprache];

  return (
    <main className="editor">
      <header className="editor-kopf">
        <div>
          <Link href="/" className="zurueck">
            ← Übersicht
          </Link>
          <h1>{bewerbung.firma || "Neue Bewerbung"}</h1>
        </div>
        <div className="editor-kopf-knoepfe">
          <a href={`/mappe/${id}`}>Ganze Mappe ansehen</a>
          <a className="knopf" href={`/api/export/${id}`}>
            PDF herunterladen
          </a>
        </div>
      </header>

      <nav className="reiter">
        {REITER.map((r) => (
          <Link
            key={r.id}
            href={`/bewerbung/${id}?seite=${r.id}`}
            className={r.id === aktuell ? "aktiv" : ""}
          >
            {r.titel}
          </Link>
        ))}
      </nav>

      <div className="editor-spalten">
        <section className="einstellungen">
          {aktuell === "deckblatt" && (
            <>
              <h2>Deckblatt</h2>

              <form action={bewerbungSichern} className="karte">
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="bereich" value="deckblatt" />

                <h3>Stelle</h3>
                <p className="hinweis">
                  Die Position erscheint auf dem Deckblatt und im Betreff des
                  Anschreibens.
                </p>
                <div className="feldpaar">
                  <label>
                    Firma
                    <input name="firma" defaultValue={bewerbung.firma} />
                  </label>
                  <label>
                    Position
                    <input name="position" defaultValue={bewerbung.position} />
                  </label>
                  <label>
                    Datum
                    <input type="date" name="datum" defaultValue={bewerbung.datum} />
                  </label>
                  <label>
                    Sprache
                    <select key={sprache} name="sprache" defaultValue={sprache}>
                      <option value="de">Deutsch</option>
                      <option value="en">Englisch</option>
                    </select>
                  </label>
                </div>

                <h3>Name</h3>
                <p className="hinweis">
                  Steht auf dem Deckblatt, unter dem Anschreiben und als Namenszug
                  auf der Abschlussseite. Leer lassen nimmt den Namen aus dem
                  Profil ({profilName}).
                </p>
                <input
                  name="name"
                  defaultValue={bewerbung.name}
                  placeholder={profilName}
                />
                <label className="kasten">
                  <input
                    type="checkbox"
                    name="nameFett"
                    value="ja"
                    defaultChecked={bewerbung.nameFett}
                  />
                  <span>Name auf dem Deckblatt fett setzen</span>
                </label>

                <h3>Zeile über der Jobbezeichnung</h3>
                <p className="hinweis">
                  Vorbelegt mit „Ihr neuer" und frei änderbar — „Ihre neue",
                  „Verstärkung als" oder leer. Leer blendet die Zeile aus. Sie
                  steht auch im Betreff des Anschreibens.
                </p>
                <input
                  name="deckblattZeile"
                  defaultValue={bewerbung.deckblattZeile}
                  placeholder="Ihr neuer"
                />

                <h3>Textschrift</h3>
                <p className="hinweis">
                  Gilt für die ganze Mappe. Die Schrift ändert die Textmetrik und
                  damit den Umbruch des Lebenslaufs.
                </p>
                {/* `key` am gespeicherten Wert: ohne das behält ein unkontrolliertes
                    Auswahlfeld nach dem Speichern seinen alten DOM-Wert und
                    schreibt ihn beim nächsten Mal zurück. */}
                <select key={bewerbung.schrift} name="schrift" defaultValue={bewerbung.schrift}>
                  {SCHRIFTEN.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <ul className="schriftliste">
                  {SCHRIFTEN.map((s) => (
                    <li key={s.id} style={{ fontFamily: schriftStapel(s.id) }}>
                      <strong>{s.name}</strong> — {s.charakter}
                    </li>
                  ))}
                </ul>

                <h3>Farben</h3>
                <p className="hinweis">
                  Die Überschriftenfarbe gilt für Deckblatt, Anschreiben und
                  Lebenslauf gemeinsam. Kopf- und Fußband stehen auf Deckblatt und
                  Anschreiben. Die Schriftfarbe im Fußband ergibt sich selbst:
                  hell auf dunklem Grund, dunkel auf hellem.
                </p>
                <div className="farbreihe">
                  <Farbfeld
                    name="akzentfarbe"
                    beschriftung="Überschriften"
                    wert={bewerbung.akzentfarbe}
                  />
                  <Farbfeld
                    name="kopfzeilenfarbe"
                    beschriftung="Kopfzeile"
                    wert={bewerbung.kopfzeilenfarbe}
                  />
                  <Farbfeld
                    name="fusszeilenfarbe"
                    beschriftung="Fußzeile"
                    wert={bewerbung.fusszeilenfarbe}
                  />
                </div>

                <div className="knopfreihe">
                  <button type="submit">Speichern</button>
                </div>
              </form>

              <div className="karte">
                <h3>Firmenlogo</h3>
                <p className="hinweis">
                  Steht im Kopfband von Deckblatt und Anschreiben. Wird nicht
                  zugeschnitten.
                </p>
                <Bildplatz
                  id={id}
                  verwendung="logo"
                  beschriftung=""
                  datei={bewerbung.logo}
                  seitenverhaeltnis={391 / 84}
                  mitZuschnitt={false}
                />
              </div>

              <div className="karte">
                <h3>Foto</h3>
                <p className="hinweis">
                  Im Rahmen ziehen verschiebt den Ausschnitt — vergrößert in
                  beide Richtungen. Der Rahmen hat dasselbe Seitenverhältnis wie
                  im Dokument.
                </p>
                <Bildplatz
                  id={id}
                  verwendung="fotoDeckblatt"
                  beschriftung=""
                  datei={bewerbung.fotoDeckblatt}
                  ausschnitt={bewerbung.zuschnittDeckblatt}
                  seitenverhaeltnis={595 / 480}
                />
              </div>
            </>
          )}

          {aktuell === "anschreiben" && (
            <>
              <h2>Anschreiben</h2>

              <form action={bewerbungSichern} className="karte">
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="bereich" value="anschreiben" />

                <h3>Ansprechpartner</h3>
                <p className="hinweis">
                  Ohne Namen steht dort „Sehr geehrte Damen und Herren".
                </p>
                <div className="feldpaar">
                  <label>
                    Anrede
                    <input
                      name="anrede"
                      defaultValue={bewerbung.ansprechpartner?.anrede ?? ""}
                      placeholder="Sehr geehrter Herr"
                    />
                  </label>
                  <label>
                    Name
                    <input
                      name="ansprechpartner"
                      defaultValue={bewerbung.ansprechpartner?.name ?? ""}
                    />
                  </label>
                </div>

                <h3>Betreff</h3>
                <p className="hinweis">
                  Leer lassen setzt ihn wie bisher aus der Zeile über der
                  Jobbezeichnung und der Position zusammen (
                  {betreff({ ...bewerbung, anschreibenBetreff: undefined }) ||
                    "derzeit leer"}
                  ). Ein eigener Wortlaut gilt stattdessen — und läuft der
                  Position dann nicht mehr hinterher.
                </p>
                <input
                  name="anschreibenBetreff"
                  defaultValue={bewerbung.anschreibenBetreff ?? ""}
                  placeholder={betreff({
                    ...bewerbung,
                    anschreibenBetreff: undefined,
                  })}
                />

                <h3>Text</h3>
                <p className="hinweis">
                  Ein Absatz je Leerzeile. <code>{"{{POSITION}}"}</code> wird beim
                  Setzen durch die Position ersetzt. Der Text ist uneingeschränkt
                  editierbar.
                </p>
                <textarea
                  name="anschreiben"
                  rows={20}
                  defaultValue={bewerbung.anschreibenAbsaetze.join("\n\n")}
                />

                <h3>Schluss</h3>
                <p className="hinweis">
                  Grußformel, Unterschrift und Name stehen in dieser Reihenfolge
                  unter dem Text. Eine leere Grußformel lässt die Zeile weg. Der
                  Name gilt für die ganze Mappe; leer nimmt den aus dem Profil
                  ({profilName}).
                </p>
                <div className="feldpaar">
                  <label>
                    Grußformel
                    <input
                      name="anschreibenGruss"
                      defaultValue={
                        bewerbung.anschreibenGruss ?? briefVorlage.closing
                      }
                      placeholder="Viele Grüße sendet,"
                    />
                  </label>
                  <label>
                    Name
                    <input
                      name="name"
                      defaultValue={bewerbung.name}
                      placeholder={profilName}
                    />
                  </label>
                </div>

                <div className="knopfreihe">
                  <button type="submit">Speichern</button>
                </div>
              </form>

              <div className="karte">
                <h3>Unterschrift</h3>
                <p className="hinweis">
                  Steht zwischen Grußformel und Name. Wird nicht zugeschnitten —
                  am besten ein freigestelltes Bild mit durchsichtigem Grund.
                  Ohne Bild rückt der Name direkt unter die Grußformel.
                </p>
                <Bildplatz
                  id={id}
                  verwendung="unterschrift"
                  beschriftung=""
                  datei={bewerbung.unterschrift}
                  seitenverhaeltnis={118 / 50}
                  mitZuschnitt={false}
                />
              </div>
            </>
          )}

          {aktuell === "lebenslauf" && (
            <>
              <h2>Lebenslauf</h2>

              <form action={bewerbungSichern} className="karte">
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="bereich" value="lebenslauf" />

                <h3>Beruflicher Werdegang</h3>
                <p className="hinweis">
                  Auswahl und Reihenfolge. Die Seiten brechen von selbst um,
                  sobald eine voll ist.
                </p>
                {profil.experience.map((station) => (
                  <label key={station.id} className="kasten">
                    <input
                      type="checkbox"
                      name="stationen"
                      value={station.id}
                      defaultChecked={bewerbung.stationen.includes(station.id)}
                    />
                    <span>
                      {station.period} — {text(station.role, sprache)},{" "}
                      {station.organization}
                    </span>
                  </label>
                ))}

                <h3>Qualifikation</h3>
                {profil.education.map((eintrag) => (
                  <label key={eintrag.id} className="kasten">
                    <input
                      type="checkbox"
                      name="ausbildung"
                      value={eintrag.id}
                      defaultChecked={bewerbung.ausbildung.includes(eintrag.id)}
                    />
                    <span>
                      {eintrag.period} — {text(eintrag.title, sprache)}
                    </span>
                  </label>
                ))}

                <div className="knopfreihe">
                  <button type="submit">Speichern</button>
                </div>
              </form>

              {/* Je Station eine Karte: Benennung, Notiz, Punkte und Logo an
                  einer Stelle. Alles davon gehört zum Werdegang und nicht zur
                  einzelnen Bewerbung — eine Änderung wirkt auf alle
                  Bewerbungen. Derselbe Lebenslauf geht bei denselben
                  Personaldienstleistern mehrfach ein, und zwei Fassungen
                  derselben Station wären dort ein Widerspruch. */}
              <h2>Stationen des Werdegangs</h2>
              <p className="hinweis">
                Was hier geändert wird, gilt für alle Bewerbungen — auch für
                bereits gespeicherte.
              </p>

              {profil.careerBreaks.length > 0 ? (
                <div className="karte">
                  <h3>{familienzeit(profil, sprache).zeitraum} — Familienzeit</h3>
                  <p className="hinweis">
                    Die erste Station des Werdegangs. Sie hat keine eigene Zeile
                    im Datensatz: Zeitraum und Wortlaut entstehen aus den
                    Auszeiten. Ein geleertes Feld nimmt deshalb wieder die
                    Vorgabe, es bleibt nicht leer.
                  </p>

                  <form action={familienzeitSichern}>
                    <input type="hidden" name="id" value={id} />

                    <div className="feldpaar">
                      <label>
                        Bezeichnung
                        <input
                          name="titel"
                          defaultValue={profil.careerBreakTitle?.de ?? ""}
                          placeholder={FAMILIENZEIT_TITEL}
                        />
                      </label>
                      <label>
                        Zeitraum
                        <input
                          name="zeitraum"
                          defaultValue={profil.careerBreakPeriod ?? ""}
                          placeholder={auszeitZeitraum(profil)}
                        />
                      </label>
                    </div>

                    <label>
                      Beschreibung
                      <input
                        name="beschreibung"
                        defaultValue={profil.careerBreakSubtitle?.de ?? ""}
                        placeholder={FAMILIENZEIT_BESCHREIBUNG}
                      />
                    </label>

                    <p className="hinweis">
                      Der Satz unter dem Band. Leer lassen entfernt ihn.
                    </p>
                    <textarea
                      name="notiz"
                      rows={3}
                      defaultValue={profil.careerBreakNote?.de ?? ""}
                    />

                    <div className="knopfreihe">
                      <button type="submit">Familienzeit übernehmen</button>
                    </div>
                  </form>
                </div>
              ) : null}

              {profil.experience.map((station) => (
                <div className="karte" key={station.id}>
                  <h3>
                    {station.period} — {station.organization}
                  </h3>

                  <form action={stationSichern}>
                    <input type="hidden" name="id" value={id} />
                    <input type="hidden" name="stationId" value={station.id} />

                    <div className="feldpaar">
                      <label>
                        Bezeichnung
                        <input name="rolle" defaultValue={station.role.de} />
                      </label>
                      <label>
                        Firma
                        <input
                          name="organisation"
                          defaultValue={station.organization}
                        />
                      </label>
                      <label>
                        Ort
                        <input name="ort" defaultValue={station.location ?? ""} />
                      </label>
                    </div>

                    <p className="hinweis">
                      Der nachgestellte Satz steht sonst unter den Punkten. Leer
                      lassen entfernt ihn.
                    </p>
                    <textarea
                      name="notiz"
                      rows={2}
                      defaultValue={station.note?.de ?? ""}
                    />
                    <label className="kasten">
                      <input
                        type="checkbox"
                        name="notizVorn"
                        value="ja"
                        defaultChecked={station.noteBefore ?? false}
                      />
                      <span>Satz über die Punkte stellen statt darunter</span>
                    </label>

                    <div className="knopfreihe">
                      <button type="submit">Station übernehmen</button>
                    </div>
                  </form>

                  <Unterpunkte
                    id={id}
                    stationId={station.id}
                    beschriftung={`Tätigkeitsschwerpunkte — eine Zeile je Punkt, höchstens ${MAX_PUNKTE}`}
                    punkte={(station.bullets ?? []).map((b) => text(b, sprache))}
                    hoechstzahl={MAX_PUNKTE}
                  />

                  <Bildplatz
                    id={id}
                    verwendung="stationsLogo"
                    stationId={station.id}
                    beschriftung="Logo"
                    datei={station.logo ? bildDatei(station.logo) : undefined}
                    seitenverhaeltnis={22 / 9}
                    mitZuschnitt={false}
                  />
                </div>
              ))}
            </>
          )}

          {aktuell === "abschluss" && (
            <>
              <h2>Abschlussseite</h2>

              <form action={bewerbungSichern} className="karte">
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="bereich" value="abschluss" />

                <h3>Text</h3>
                <p className="hinweis">
                  Überschrift und Absätze der Seite, ein Absatz je Leerzeile.
                  <code>{"{{TELEFON}}"}</code> wird durch die Nummer aus dem
                  Profil ersetzt und dort halbfett gesetzt. Eine leere
                  Überschrift lässt sie weg.
                </p>
                <input
                  name="abschlussTitel"
                  defaultValue={bewerbung.abschlussTitel ?? abschlussVorlage.headline}
                  placeholder={abschlussVorlage.headline}
                />
                <textarea
                  name="abschlussAbsaetze"
                  rows={8}
                  defaultValue={(
                    bewerbung.abschlussAbsaetze ?? abschlussVorlage.paragraphs
                  ).join("\n\n")}
                />

                <h3>Farben</h3>
                <p className="hinweis">
                  Die Abschlussseite hat eigene Farben, unabhängig von der
                  Überschriftenfarbe der übrigen Seiten.
                </p>
                <div className="farbreihe">
                  <Farbfeld
                    name="abschlussSeitenfarbe"
                    beschriftung="Seitenfarbe"
                    wert={bewerbung.abschlussSeitenfarbe}
                  />
                  <Farbfeld
                    name="abschlussSchriftfarbe"
                    beschriftung="Schriftfarbe"
                    wert={bewerbung.abschlussSchriftfarbe}
                  />
                </div>

                <h3>Schreibschrift der Unterschrift</h3>
                <p className="hinweis">
                  Der Namenszug bleibt echter Text — kein Bild. Nur hier im
                  Einsatz, nie im Fließtext.
                </p>
                <select
                  key={bewerbung.signaturSchrift}
                  name="signaturSchrift"
                  defaultValue={bewerbung.signaturSchrift}
                >
                  {SIGNATUR_SCHRIFTEN.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <ul className="schriftliste">
                  {SIGNATUR_SCHRIFTEN.map((s) => (
                    <li key={s.id}>
                      <span
                        className="signaturprobe"
                        style={{
                          fontFamily: `"${s.name}", cursive`,
                          fontSize: `${s.groesse}pt`,
                        }}
                      >
                        {profil.profile.firstName} {profil.profile.lastName}
                      </span>
                      <strong>{s.name}</strong> — {s.charakter}
                    </li>
                  ))}
                </ul>

                <div className="knopfreihe">
                  <button type="submit">Speichern</button>
                </div>
              </form>

              <div className="karte">
                <h3>Foto</h3>
                <p className="hinweis">
                  Runder Ausschnitt. Im Rahmen ziehen verschiebt ihn.
                </p>
                <Bildplatz
                  id={id}
                  verwendung="fotoAbschluss"
                  beschriftung=""
                  datei={bewerbung.fotoAbschluss}
                  ausschnitt={bewerbung.zuschnittAbschluss}
                  seitenverhaeltnis={1}
                  rund
                />
              </div>
            </>
          )}

          {aktuell === "stellenanzeige" && (
            <>
              <h2>Infos zur Stellenanzeige</h2>
              <p className="hinweis">
                Die Ablage zur ausgeschriebenen Stelle: wo sie stand, an wen man
                sich wendet, bis wann. Alles freiwillig, alles nur für einen
                selbst — <strong>nichts davon steht in einem Dokument oder im
                PDF</strong>. Firma, Position und Ansprechpartner im Brief
                stehen weiter auf den Reitern Deckblatt und Anschreiben.
              </p>

              <form action={bewerbungSichern} className="karte">
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="bereich" value="stellenanzeige" />

                <h3>Woher</h3>
                <div className="feldpaar">
                  <label>
                    Quelle
                    <input
                      name="anzeigeQuelle"
                      defaultValue={bewerbung.stellenanzeige.quelle ?? ""}
                      placeholder="Portal, Firmenseite, Empfehlung"
                    />
                  </label>
                  <label>
                    Kennung der Anzeige
                    <input
                      name="anzeigeReferenz"
                      defaultValue={bewerbung.stellenanzeige.referenz ?? ""}
                      placeholder="Referenznummer"
                    />
                  </label>
                </div>
                <label>
                  Adresse der Anzeige
                  <input
                    name="anzeigeUrl"
                    defaultValue={bewerbung.stellenanzeige.url ?? ""}
                    placeholder="https://"
                  />
                </label>

                <h3>Die Stelle</h3>
                <div className="feldpaar">
                  <label>
                    Arbeitsort
                    <input
                      name="anzeigeArbeitsort"
                      defaultValue={bewerbung.stellenanzeige.arbeitsort ?? ""}
                    />
                  </label>
                  <label>
                    Arbeitszeit
                    <input
                      name="anzeigeArbeitszeit"
                      defaultValue={bewerbung.stellenanzeige.arbeitszeit ?? ""}
                      placeholder="Vollzeit, Schicht, hybrid"
                    />
                  </label>
                  <label>
                    Vergütung
                    <input
                      name="anzeigeVerguetung"
                      defaultValue={bewerbung.stellenanzeige.verguetung ?? ""}
                    />
                  </label>
                  <label>
                    Bewerbungsfrist
                    <input
                      type="date"
                      name="anzeigeFrist"
                      defaultValue={bewerbung.stellenanzeige.frist ?? ""}
                    />
                  </label>
                </div>

                <h3>Kontakt aus der Anzeige</h3>
                <p className="hinweis">
                  Muss nicht dieselbe Person sein wie die Anrede im Anschreiben —
                  oft steht in der Anzeige die Personalabteilung und im Brief die
                  Fachabteilung.
                </p>
                <div className="feldpaar">
                  <label>
                    Name
                    <input
                      name="anzeigeKontakt"
                      defaultValue={bewerbung.stellenanzeige.kontakt ?? ""}
                    />
                  </label>
                  <label>
                    Telefon
                    <input
                      name="anzeigeTelefon"
                      defaultValue={bewerbung.stellenanzeige.telefon ?? ""}
                    />
                  </label>
                  <label>
                    E-Mail
                    <input
                      name="anzeigeEmail"
                      defaultValue={bewerbung.stellenanzeige.email ?? ""}
                    />
                  </label>
                </div>

                <h3>Text der Anzeige</h3>
                <p className="hinweis">
                  Die Anzeige im Wortlaut, zum Nachlesen vor dem Gespräch —
                  Anzeigen verschwinden aus dem Netz, sobald die Stelle besetzt
                  ist.
                </p>
                <textarea
                  name="anzeigeText"
                  rows={14}
                  defaultValue={bewerbung.stellenanzeige.text ?? ""}
                />

                <h3>Notizen</h3>
                <p className="hinweis">
                  Eindrücke, Rückrufe, was beim Nachfassen gesagt wurde.
                </p>
                <textarea
                  name="anzeigeNotizen"
                  rows={6}
                  defaultValue={bewerbung.stellenanzeige.notizen ?? ""}
                />

                <div className="knopfreihe">
                  <button type="submit">Speichern</button>
                </div>
              </form>
            </>
          )}

          <form action={bewerbungLoeschen} className="karte gefahrkarte">
            <input type="hidden" name="id" value={id} />
            <button type="submit" className="gefahr">
              Bewerbung löschen
            </button>
          </form>
        </section>

        {/* Die Vorschau zeigt genau die Seite, die der Reiter gerade einstellt.
            Nur verkleinert dargestellt — gerechnet wird in echten Millimetern,
            damit sie dem Druckergebnis entspricht.

            Auch der Lebenslauf ist wieder ein Stapel fester Blätter (siehe
            components/Blattsatz.tsx). Damit zeigt die Vorschau ohne Umweg
            genau das, was gedruckt wird — ein Drucklauf für die Ansicht ist
            nicht mehr nötig. */}
        {/* Die Ablage zur Stellenanzeige hat keine Vorschau — sie ist keine
            Seite. Ohne die Spalte nimmt der Einstellungsbereich die ganze
            Breite ein, das Raster ist darauf ausgelegt. */}
        {aktuell !== "stellenanzeige" && (
          <aside className="vorschau">
            <div className="vorschau-buehne">
              <Mappe profil={profil} bewerbung={bewerbung} abschnitte={[aktuell]} />
            </div>
          </aside>
        )}
      </div>
    </main>
  );
}
