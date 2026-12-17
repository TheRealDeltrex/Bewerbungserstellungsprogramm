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
import { SpeichernKnopf } from "@/components/ui/SpeichernKnopf";
import { speicher } from "@/data/speicher";
import { bewerbungSichern, bewerbungLoeschen } from "@/app/aktionen";
import { vollerName } from "@/domain/profile";
import { betreff, ELEMENTE, ausgeblendeteKennungen } from "@/domain/bewerbung";
import { Bildplatz } from "@/app/bewerbung/[id]/Bildplatz";
import { Farbfeld } from "@/app/bewerbung/[id]/Farbfeld";
import { SCHRIFTEN, SIGNATUR_SCHRIFTEN, schriftStapel } from "@/domain/schriften";
import {
  Mappe,
  mappenTeile,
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
type ReiterId = Abschnitt | "stellenanzeige" | "mappe";

const REITER: { id: ReiterId; titel: string }[] = [
  ...ALLE_ABSCHNITTE.map((id) => ({ id: id as ReiterId, titel: ABSCHNITT_TITEL[id] })),
  { id: "mappe", titel: "Mappe & Layout" },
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
  const profilName = vollerName(profil);
  const aktuell: ReiterId = REITER.find((r) => r.id === seite)?.id ?? "deckblatt";
  const naechster = REITER[REITER.findIndex((r) => r.id === aktuell) + 1];
  // Was vor dem Herunterladen noch fehlt. Kein Verbot — nur ein Hinweis.
  const fehlt = [
    !bewerbung.firma.trim() && "Firma",
    !bewerbung.position.trim() && "Stelle",
  ].filter(Boolean) as string[];

  // Die Wortlaute aus dem Profil sind die Vorbelegung der Textfelder. Steht in
  // der Bewerbung nichts, zeigt das Feld den Vorlagentext — was drinsteht, ist
  // damit immer das, was auch im Dokument steht.
  const briefVorlage = profil.vorlagen.anschreiben;
  const abschlussVorlage = profil.vorlagen.abschluss;
  const ausgeblendet = ausgeblendeteKennungen(profil, bewerbung);
  const ohne = new Set(bewerbung.layout.ohne);
  const teile = mappenTeile(bewerbung);
  const brief = [betreff(bewerbung), ...bewerbung.anschreibenAbsaetze].join(" ");
  const hinweise = [
    /\(Kopie\)\s*$/i.test(bewerbung.firma) && "Kopie prüfen. Stimmen Firma, Logo und Ansprechperson?",
    /\[(?:Betrag|Gehalt|Name|Firma|Ort|Datum|Position|Anrede|bitte)[^\]]*\]|\{\{(?!POSITION\}\})\w+\}\}/i.test(brief)
      && "Im Anschreiben steht noch ein Platzhalter.",
    !bewerbung.anschreibenAbsaetze.some((s) => s.trim()) && "Der Brieftext fehlt.",
  ].filter(Boolean);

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
          <Link href="/profil">Mein Profil</Link>
          <a href={`/mappe/${id}`}>Ganze Mappe ansehen</a>
          <a className="knopf" href={`/api/export/${id}`}>
            Mappe als PDF
          </a>
          {fehlt.length > 0 ? (
            <span className="warnung kopf-warnung">
              Noch leer: {fehlt.join(" und ")} (Reiter Deckblatt)
            </span>
          ) : null}
        </div>
      </header>

      {hinweise.length > 0 && (
        <div className="warnung" role="status">{hinweise.join(" ")}</div>
      )}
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
          {(aktuell === "deckblatt" || aktuell === "abschluss") && !teile.includes(aktuell) && (
            <p className="hinweis">Diese Seite ist in der Mappe ausgeblendet. Sie können sie unter
              {" "}<Link href={`/bewerbung/${id}?seite=mappe`}>Mappe &amp; Layout</Link> aktivieren.</p>
          )}
          {aktuell === "mappe" && (
            <form action={bewerbungSichern} className="karte">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="bereich" value="mappe" />
              <h2>Ihre Bewerbungsmappe</h2>
              <p className="hinweis">Anschreiben und Lebenslauf sind immer dabei.
                Die Auswahl gilt nur für diese Bewerbung. Ausgeblendete Inhalte bleiben gespeichert.</p>
              {(["Seiten", "Bilder", "Persönliche Angaben"] as const).map((titel, index) => (
                <fieldset className="auswahl" key={titel}>
                  <legend>{titel}</legend>
                  {([["deckblatt", "abschluss"], ["logo", "fotoDeckblatt", "fotoAbschluss", "stationslogos"],
                    ["geburt", "links"]] as const)[index].map((key) => (
                    <label className="kasten" key={key}>
                      <input type="checkbox" name={key} defaultChecked={!ohne.has(key)} />
                      <span>{ELEMENTE[key]}</span>
                    </label>
                  ))}
                </fieldset>
              ))}
              <p className="hinweis">Eigene Texte und manuell eingetragene Fußzeilen bleiben unverändert.</p>
              <label>Abstände im Lebenslauf
                <select name="abstand" defaultValue={bewerbung.layout.abstand ?? "normal"}>
                  <option value="kompakt">Kompakt</option>
                  <option value="normal">Standard</option>
                  <option value="luftig">Großzügig</option>
                </select>
              </label>
              <div className="knopfreihe"><SpeichernKnopf>Auswahl speichern</SpeichernKnopf></div>
            </form>
          )}
          {aktuell === "deckblatt" && (
            <>
              <h2>Deckblatt</h2>

              <form action={bewerbungSichern} className="karte">
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="bereich" value="deckblatt" />

                <h3>Stelle</h3>
                <p className="hinweis">
                  Bei welcher Firma bewerben Sie sich, und auf welche Stelle? Die
                  Stelle erscheint groß auf dem Deckblatt und im Betreff des
                  Anschreibens.
                </p>
                <div className="feldpaar">
                  <label>
                    Firma
                    <input name="firma" defaultValue={bewerbung.firma} />
                  </label>
                  <label>
                    Stelle (Jobbezeichnung)
                    <input name="position" defaultValue={bewerbung.position} />
                  </label>
                  <label>
                    Datum
                    <input type="date" name="datum" defaultValue={bewerbung.datum} />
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
                  Steht über der Stelle, zum Beispiel „Ihr neuer“, „Ihre neue“
                  oder „Verstärkung als“. Leer lassen, wenn Sie keine Zeile
                  möchten. Sie steht auch im Betreff des Anschreibens.
                </p>
                <input
                  name="deckblattZeile"
                  defaultValue={bewerbung.deckblattZeile}
                  placeholder="Ihr neuer"
                />

                <h3>Textschrift</h3>
                <p className="hinweis">
                  Gilt für alle Seiten der Mappe. Im Zweifel bei Calibri bleiben —
                  diese Schrift kennen die meisten Personalabteilungen.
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
                  Tipp: Nehmen Sie die Farbe aus dem Firmenlogo für die
                  Überschriften. Die Überschriftenfarbe gilt für Deckblatt,
                  Anschreiben und Lebenslauf. Kopf- und Fußzeile sind die Streifen
                  oben und unten auf Deckblatt und Anschreiben; die Schrift darin
                  wird automatisch hell oder dunkel.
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
                  <SpeichernKnopf />
                </div>
              </form>

              <div className="karte">
                <h3>Firmenlogo</h3>
                <p className="hinweis">
                  Das Logo der Firma, bei der Sie sich bewerben. Es steht oben
                  auf Deckblatt und Anschreiben. Tipp: Auf der Webseite der Firma
                  mit Rechtsklick „Bild speichern unter“.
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
                  Ein Bewerbungsfoto von Ihnen. Mit der Maus im Rahmen ziehen
                  verschiebt den Ausschnitt, der Regler vergrößert. So wie im
                  Rahmen erscheint es auch im Dokument.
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

                <h3>Ansprechperson</h3>
                <p className="hinweis">
                  Steht in der Stellenanzeige jemand, an den Sie schreiben sollen?
                  Dann hier eintragen. Ohne Namen beginnt der Brief mit „Sehr
                  geehrte Damen und Herren,“.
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
                <label className="kasten">
                  <input type="checkbox" name="ohneAnredeKomma" defaultChecked={bewerbung.layout.ohneAnredeKomma} />
                  <span>Anrede ohne Komma (z. B. Schweiz)</span>
                </label>

                <h3>Betreff</h3>
                <p className="hinweis">
                  Die fett gedruckte Zeile über dem Brief. Leer lassen, dann
                  lautet sie automatisch „
                  {betreff({ ...bewerbung, anschreibenBetreff: undefined }) ||
                    "…"}
                  “ und passt sich an, wenn Sie die Stelle ändern.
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
                  Ihr Brief. Eine leere Zeile beginnt einen neuen Absatz.{" "}
                  <code>{"{{POSITION}}"}</code> wird automatisch durch die Stelle
                  ersetzt. <code>{"{{EIGENER_TEXT}}"}</code> markiert, wo Ihr
                  eigener Absatz hingehört — ersetzen Sie es durch Ihren Text.
                  Achten Sie bei einer Anrede ohne Komma auf den Großbuchstaben
                  am Anfang des Brieftexts und die passende Grußformel.
                </p>
                <textarea
                  name="anschreiben"
                  rows={20}
                  defaultValue={bewerbung.anschreibenAbsaetze.join("\n\n")}
                />

                <h3>Schluss</h3>
                <p className="hinweis">
                  Unter dem Brief stehen Grußformel, Unterschrift und Name. Leer
                  gelassener Name: es gilt der aus Ihrem Profil ({profilName}).
                </p>
                <div className="feldpaar">
                  <label>
                    Grußformel
                    <input
                      name="anschreibenGruss"
                      defaultValue={
                        bewerbung.anschreibenGruss ?? briefVorlage.gruss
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
                  <SpeichernKnopf />
                </div>
              </form>

              <div className="karte">
                <h3>Unterschrift</h3>
                <p className="hinweis">
                  Freiwillig. Unterschreiben Sie auf weißem Papier, fotografieren
                  oder scannen Sie es und laden Sie das Bild hier hoch. Am
                  schönsten wirkt ein PNG mit durchsichtigem Hintergrund.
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

              <div className="karte">
                <p className="hinweis">
                  Der Inhalt des Lebenslaufs steht in Ihrem Profil und gilt für
                  alle Bewerbungen. Hier wählen Sie nur, was in <em>dieser</em>{" "}
                  Bewerbung erscheint.
                </p>
                <Link className="knopf" href="/profil?seite=lebenslauf">
                  Lebenslauf-Inhalte bearbeiten
                </Link>
              </div>

              <form action={bewerbungSichern} className="karte">
                <input type="hidden" name="id" value={id} />
                <input type="hidden" name="bereich" value="lebenslauf" />

                <h3>Was soll in dieser Bewerbung erscheinen?</h3>
                {profil.lebenslauf.map((abschnitt) => (
                  <fieldset key={abschnitt.id} className="auswahl">
                    <input type="hidden" name="alle" value={abschnitt.id} />
                    <label className="kasten abschnittswahl">
                      <input
                        type="checkbox"
                        name="sichtbar"
                        value={abschnitt.id}
                        defaultChecked={!ausgeblendet.has(abschnitt.id)}
                      />
                      <strong>{abschnitt.titel || "Ohne Überschrift"}</strong>
                    </label>
                    {abschnitt.optional && <p className="hinweis">Wählen Sie passende Projekte einzeln aus.
                      Ohne Auswahl entfällt der Abschnitt.</p>}
                    {[
                      ...abschnitt.eintraege.map((e) => ({
                        id: e.id,
                        name: [e.zeitraum, e.titel, e.organisation].filter(Boolean).join(" — "),
                      })),
                      ...abschnitt.zeilen.map((z) => ({
                        id: z.id,
                        name: z.beschriftung || z.wert,
                      })),
                    ].map((teil) => (
                      <label key={teil.id} className="kasten eingerueckt">
                        <input type="hidden" name="alle" value={teil.id} />
                        <input
                          type="checkbox"
                          name="sichtbar"
                          value={teil.id}
                          defaultChecked={!ausgeblendet.has(teil.id)}
                        />
                        <span>{teil.name || "(leer)"}</span>
                      </label>
                    ))}
                  </fieldset>
                ))}

                <div className="knopfreihe">
                  <SpeichernKnopf>Auswahl speichern</SpeichernKnopf>
                </div>
              </form>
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
                  Die letzte Seite der Mappe. Eine leere Zeile beginnt einen neuen
                  Absatz. <code>{"{{TELEFON}}"}</code> wird durch Ihre
                  Telefonnummer ersetzt und hervorgehoben.
                </p>
                <input
                  name="abschlussTitel"
                  defaultValue={bewerbung.abschlussTitel ?? abschlussVorlage.titel}
                  placeholder={abschlussVorlage.titel}
                />
                <textarea
                  name="abschlussAbsaetze"
                  rows={8}
                  defaultValue={(
                    bewerbung.abschlussAbsaetze ?? abschlussVorlage.absaetze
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
                  Ihr Name in Schreibschrift am Ende der Abschlussseite.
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
                        {profilName}
                      </span>
                      <strong>{s.name}</strong> — {s.charakter}
                    </li>
                  ))}
                </ul>

                <div className="knopfreihe">
                  <SpeichernKnopf />
                </div>
              </form>

              <div className="karte">
                <h3>Foto</h3>
                <p className="hinweis">
                  Erscheint rund. Mit der Maus im Rahmen ziehen verschiebt den
                  Ausschnitt.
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
                  <SpeichernKnopf />
                </div>
              </form>
            </>
          )}

          {/* Weiter zum nächsten Reiter: wer zum ersten Mal da ist, wird so
              einmal durch alle Seiten geführt. */}
          {naechster ? (
            <div className="weiter">
              <Link className="knopf zweitrangig" href={`/bewerbung/${id}?seite=${naechster.id}`}>
                Weiter: {naechster.titel} →
              </Link>
            </div>
          ) : null}

          <details className="karte gefahrkarte loeschen">
            <summary>Diese Bewerbung löschen …</summary>
            <form action={bewerbungLoeschen}>
              <input type="hidden" name="id" value={id} />
              <p className="hinweis">
                Die Bewerbung verschwindet mit allen Texten und Einstellungen.
                Ihr Profil und bereits heruntergeladene PDFs bleiben erhalten.
                Das lässt sich nicht rückgängig machen.
              </p>
              <button type="submit" className="gefahr">
                Endgültig löschen
              </button>
            </form>
          </details>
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
              <Mappe profil={profil} bewerbung={bewerbung} abschnitte={aktuell === "mappe" ? teile : [aktuell]} />
            </div>
          </aside>
        )}
      </div>
    </main>
  );
}
