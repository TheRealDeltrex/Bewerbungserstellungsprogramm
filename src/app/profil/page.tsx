// Das Profil bearbeiten: persönliche Daten, Lebenslauf und Textvorlagen.
//
// Alles hier gilt für alle Bewerbungen. Eine einzelne Bewerbung kann Teile
// des Lebenslaufs ausblenden, aber keinen Wortlaut ändern.
//
// Bewusst ohne Ziehen und Ablegen: Verschieben geht über Pfeilknöpfe. Das ist
// langsamer, aber jeder versteht es sofort, und es funktioniert auch ohne Maus.

import Link from "next/link";
import { SpeichernKnopf } from "@/components/ui/SpeichernKnopf";
import { speicher } from "@/data/speicher";
import {
  abschnittAnlegen,
  abschnittLoeschen,
  abschnittSichern,
  abschnittVerschieben,
  eintragAnlegen,
  eintragLoeschen,
  eintragSichern,
  eintragVerschieben,
  personSichern,
  vorlagenSichern,
  zeileAnlegen,
  zeileVerschieben,
  zeilenSichern,
} from "@/app/profilAktionen";
import {
  ABSCHNITTSARTEN,
  MAX_PUNKTE,
  vollerName,
  fusszeile,
  type Eintrag,
  type LebenslaufAbschnitt,
} from "@/domain/profile";
import { optionaleKennungen, vorgabeBewerbung } from "@/domain/bewerbung";
import { Mappe } from "@/components/Mappe";
import { Bildplatz } from "@/app/bewerbung/[id]/Bildplatz";
import { PunkteFeld } from "@/app/profil/PunkteFeld";

export const dynamic = "force-dynamic";

type ReiterId = "person" | "lebenslauf" | "vorlagen";

const REITER: { id: ReiterId; titel: string }[] = [
  { id: "person", titel: "Persönliche Daten" },
  { id: "lebenslauf", titel: "Lebenslauf" },
  { id: "vorlagen", titel: "Textvorlagen" },
];

const ART_NAME: Record<string, string> = Object.fromEntries(
  ABSCHNITTSARTEN.map((a) => [a.id, a.titel]),
);

export default async function ProfilBearbeiten({
  searchParams,
}: {
  searchParams: Promise<{ seite?: string }>;
}) {
  const { seite } = await searchParams;
  const aktuell: ReiterId = REITER.find((r) => r.id === seite)?.id ?? "person";

  const profil = await speicher.profil("standard");
  const p = profil.person;

  // Die Vorschau zeigt den Lebenslauf so, wie ihn die zuletzt bearbeitete
  // Bewerbung setzt (Schrift, Farbe) — aber vollständig, ohne Ausblendungen.
  const letzte = (await speicher.bewerbungen())[0];
  const basis = letzte
    ? { ...(await speicher.bewerbung(letzte.id)), ausgeblendet: [] }
    : vorgabeBewerbung(profil, "vorschau", "");
  const vorschau = {
    ...basis,
    layout: { abstand: basis.layout.abstand, auswahl: optionaleKennungen(profil) },
  };

  return (
    <main className="editor">
      <header className="editor-kopf">
        <div>
          <Link href="/" className="zurueck">
            ← Übersicht
          </Link>
          <h1>Mein Profil{vollerName(profil) ? `: ${vollerName(profil)}` : ""}</h1>
        </div>
      </header>

      <p className="hinweis einleitung">
        Was Sie hier eintragen, gilt für alle Bewerbungen und wird sofort
        gespeichert, sobald Sie auf den jeweiligen Knopf drücken. Ihre Daten
        bleiben auf diesem Rechner.
      </p>

      <nav className="reiter">
        {REITER.map((r) => (
          <Link
            key={r.id}
            href={`/profil?seite=${r.id}`}
            className={r.id === aktuell ? "aktiv" : ""}
          >
            {r.titel}
          </Link>
        ))}
      </nav>

      <div className="editor-spalten">
        <section className="einstellungen">
          {aktuell === "person" && (
            <form action={personSichern} className="karte">
              <h2>Persönliche Daten</h2>
              <p className="hinweis">
                Leere Felder erscheinen nirgends. Das Geburtsdatum ist zum
                Beispiel freiwillig.
              </p>

              <div className="feldpaar">
                <label>
                  Vorname
                  <input name="vorname" defaultValue={p.vorname} autoComplete="given-name" />
                </label>
                <label>
                  Nachname
                  <input name="nachname" defaultValue={p.nachname} autoComplete="family-name" />
                </label>
                <label>
                  Berufsbezeichnung (unter dem Namen)
                  <input
                    name="berufsbezeichnung"
                    defaultValue={p.berufsbezeichnung}
                    placeholder="z. B. Industriekauffrau"
                  />
                </label>
                <label>
                  Titel oder Abschluss dahinter
                  <input name="titelzusatz" defaultValue={p.titelzusatz} placeholder="z. B. B.A." />
                </label>
              </div>

              <h3>Anschrift</h3>
              <label>
                Straße und Hausnummer
                <input name="strasse" defaultValue={p.strasse} autoComplete="street-address" />
              </label>
              <div className="feldpaar">
                <label>
                  Postleitzahl
                  <input name="plz" defaultValue={p.plz} autoComplete="postal-code" />
                </label>
                <label>
                  Ort
                  <input name="ort" defaultValue={p.ort} autoComplete="address-level2" />
                </label>
              </div>

              <h3>Kontakt</h3>
              <div className="feldpaar">
                <label>
                  Telefon
                  <input name="telefon" type="tel" defaultValue={p.telefon} autoComplete="tel" />
                </label>
                <label>
                  E-Mail
                  <input name="email" type="email" defaultValue={p.email} autoComplete="email" />
                </label>
              </div>

              <h3>Geburt (freiwillig)</h3>
              <div className="feldpaar">
                <label>
                  Geburtsdatum
                  <input name="geburtsdatum" type="date" defaultValue={p.geburtsdatum} />
                </label>
                <label>
                  Geburtsort
                  <input name="geburtsort" defaultValue={p.geburtsort} />
                </label>
              </div>

              <h3>Links</h3>
              <p className="hinweis">
                Zum Beispiel LinkedIn, XING oder eine eigene Webseite. Leere
                Zeilen werden ignoriert.
              </p>
              {[...p.verweise, { beschriftung: "", url: "" }, { beschriftung: "", url: "" }]
                .slice(0, Math.max(p.verweise.length + 1, 2))
                .map((v, i) => (
                  <div className="feldpaar" key={i}>
                    <label>
                      Bezeichnung
                      <input
                        name="verweisBeschriftung"
                        defaultValue={v.beschriftung}
                        placeholder="z. B. LinkedIn"
                      />
                    </label>
                    <label>
                      Adresse
                      <input
                        name="verweisUrl"
                        type="url"
                        defaultValue={v.url}
                        placeholder="https://…"
                      />
                    </label>
                  </div>
                ))}

              <h3>Fußzeile</h3>
              <p className="hinweis">
                Steht unten auf jeder Seite. Leer lassen, dann wird sie aus
                Anschrift, Telefon und E-Mail gebildet.
              </p>
              <input name="fusszeile" defaultValue={p.fusszeile} placeholder={fusszeile({ ...profil, person: { ...p, fusszeile: "" } })} />

              <div className="knopfreihe">
                <SpeichernKnopf />
              </div>
            </form>
          )}

          {aktuell === "lebenslauf" && (
            <>
              <h2>Lebenslauf</h2>
              <p className="hinweis">
                Der Lebenslauf besteht aus Abschnitten, die Sie frei benennen,
                anlegen, löschen und mit ↑ ↓ sortieren können. In jeder Bewerbung
                lassen sich einzelne Abschnitte oder Einträge ausblenden.
              </p>

              {profil.lebenslauf.map((a, i) => (
                <AbschnittKarte
                  key={a.id}
                  abschnitt={a}
                  erster={i === 0}
                  letzter={i === profil.lebenslauf.length - 1}
                />
              ))}

              <form action={abschnittAnlegen} className="karte neuer-abschnitt">
                <h3>Neuen Abschnitt hinzufügen</h3>
                <div className="feldpaar">
                  <label>
                    Überschrift
                    <input name="titel" placeholder="z. B. Ehrenamt, Projekte, Zertifikate" />
                  </label>
                  <label>
                    Form
                    <select name="art" defaultValue="eintraege">
                      <option value="projekte">Projekte zur Auswahl</option>
                      {ABSCHNITTSARTEN.map((art) => (
                        <option key={art.id} value={art.id}>
                          {art.titel}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <ul className="hinweis">
                  <li><strong>Projekte zur Auswahl</strong> · Neue Einträge erscheinen erst,
                    wenn Sie sie im Lebenslauf einer Bewerbung auswählen.</li>
                  {ABSCHNITTSARTEN.map((art) => (
                    <li key={art.id}>
                      <strong>{art.titel}</strong> · {art.hinweis}
                    </li>
                  ))}
                </ul>
                <button type="submit">Abschnitt hinzufügen</button>
              </form>
            </>
          )}

          {aktuell === "vorlagen" && (
            <form action={vorlagenSichern} className="karte">
              <h2>Textvorlagen</h2>
              <p className="hinweis">
                Mit diesen Texten startet jede <strong>neue</strong> Bewerbung.
                Bestehende Bewerbungen behalten ihren Text. Ein Absatz je
                Leerzeile.
              </p>

              <h3>Anschreiben</h3>
              <label>
                Anrede, wenn keine Ansprechperson bekannt ist
                <input name="anrede" defaultValue={profil.vorlagen.anschreiben.anrede} />
              </label>
              <label>
                Text
                <textarea
                  name="anschreibenAbsaetze"
                  rows={12}
                  defaultValue={profil.vorlagen.anschreiben.absaetze.join("\n\n")}
                />
              </label>
              <p className="hinweis">
                Platzhalter: <code>{"{{POSITION}}"}</code> wird durch die Stelle
                ersetzt, <code>{"{{EIGENER_TEXT}}"}</code> markiert die Stelle für
                Ihren eigenen Absatz und verschwindet im Dokument.
              </p>
              <label>
                Grußformel
                <input name="gruss" defaultValue={profil.vorlagen.anschreiben.gruss} />
              </label>

              <h3>Abschlussseite</h3>
              <label>
                Überschrift
                <input name="abschlussTitel" defaultValue={profil.vorlagen.abschluss.titel} />
              </label>
              <label>
                Text
                <textarea
                  name="abschlussAbsaetze"
                  rows={8}
                  defaultValue={profil.vorlagen.abschluss.absaetze.join("\n\n")}
                />
              </label>
              <p className="hinweis">
                <code>{"{{TELEFON}}"}</code> wird durch Ihre Telefonnummer ersetzt.
              </p>

              <div className="knopfreihe">
                <SpeichernKnopf />
              </div>
            </form>
          )}
        </section>

        {aktuell !== "vorlagen" && (
          <aside className="vorschau">
            <div className="vorschau-buehne">
              <Mappe profil={profil} bewerbung={vorschau} abschnitte={["lebenslauf"]} />
            </div>
          </aside>
        )}
      </div>
    </main>
  );
}

/** Knöpfe zum Verschieben; ausgegraut am Anfang und am Ende der Liste. */
function Pfeile({
  aktion,
  felder,
  erster,
  letzter,
}: {
  aktion: (formular: FormData) => Promise<void>;
  felder: Record<string, string>;
  erster: boolean;
  letzter: boolean;
}) {
  const versteckt = Object.entries(felder).map(([name, wert]) => (
    <input key={name} type="hidden" name={name} value={wert} />
  ));
  return (
    <span className="pfeile">
      <form action={aktion}>
        {versteckt}
        <input type="hidden" name="richtung" value="hoch" />
        <button type="submit" className="klein" disabled={erster} title="Nach oben">
          ↑
        </button>
      </form>
      <form action={aktion}>
        {versteckt}
        <input type="hidden" name="richtung" value="runter" />
        <button type="submit" className="klein" disabled={letzter} title="Nach unten">
          ↓
        </button>
      </form>
    </span>
  );
}

function AbschnittKarte({
  abschnitt: a,
  erster,
  letzter,
}: {
  abschnitt: LebenslaufAbschnitt;
  erster: boolean;
  letzter: boolean;
}) {
  return (
    <div className="karte abschnitt">
      <div className="karte-kopf">
        <h3>{a.titel || "Ohne Überschrift"}</h3>
        <span className="hinweis">{a.optional ? "Projekte zur Auswahl" : ART_NAME[a.art]}</span>
        <Pfeile
          aktion={abschnittVerschieben}
          felder={{ abschnittId: a.id }}
          erster={erster}
          letzter={letzter}
        />
      </div>

      <form action={abschnittSichern} className="zeilenform">
        <input type="hidden" name="abschnittId" value={a.id} />
        <label>
          Überschrift
          <input name="titel" defaultValue={a.titel} />
        </label>
        {a.art === "eintraege" ? (
          <label className="kasten">
            <input type="checkbox" name="band" value="ja" defaultChecked={a.band} />
            <span>Kopfzeile der Einträge farbig hinterlegen</span>
          </label>
        ) : null}
<SpeichernKnopf className="klein">Übernehmen</SpeichernKnopf>
      </form>

      {a.art === "persoenlich" ? (
        <p className="hinweis">
          Zeigt Anschrift, Geburtsdatum, Telefon, E-Mail und Links. Bearbeiten
          unter <Link href="/profil?seite=person">Persönliche Daten</Link>.
        </p>
      ) : null}

      {a.art === "eintraege" ? (
        <>
          <form action={eintragAnlegen}>
            <input type="hidden" name="abschnittId" value={a.id} />
            <button type="submit" className="zweitrangig">
              + Eintrag hinzufügen
            </button>
          </form>
          {a.eintraege.map((e, i) => (
            <EintragKarte
              key={e.id}
              abschnittId={a.id}
              eintrag={e}
              erster={i === 0}
              letzter={i === a.eintraege.length - 1}
            />
          ))}
        </>
      ) : null}

      {a.art === "liste" ? <ListenZeilen abschnitt={a} /> : null}

      <details className="loeschen">
        <summary>Abschnitt löschen …</summary>
        <form action={abschnittLoeschen}>
          <input type="hidden" name="abschnittId" value={a.id} />
          <p className="hinweis">
            Der Abschnitt „{a.titel}“ verschwindet mit allen Einträgen aus allen
            Bewerbungen. Das lässt sich nicht rückgängig machen.
          </p>
          <button type="submit" className="gefahr">
            Endgültig löschen
          </button>
        </form>
      </details>
    </div>
  );
}

function EintragKarte({
  abschnittId,
  eintrag: e,
  erster,
  letzter,
}: {
  abschnittId: string;
  eintrag: Eintrag;
  erster: boolean;
  letzter: boolean;
}) {
  const ueberschrift = [e.zeitraum, e.titel || "Neuer Eintrag"].filter(Boolean).join(" — ");
  return (
    <details className="eintrag" open={!e.titel}>
      <summary>
        <span>{ueberschrift}</span>
        {e.organisation ? <span className="hinweis"> · {e.organisation}</span> : null}
      </summary>

      <div className="eintrag-inhalt">
        <Pfeile
          aktion={eintragVerschieben}
          felder={{ abschnittId, eintragId: e.id }}
          erster={erster}
          letzter={letzter}
        />

        <form action={eintragSichern}>
          <input type="hidden" name="abschnittId" value={abschnittId} />
          <input type="hidden" name="eintragId" value={e.id} />

          <div className="feldpaar">
            <label>
              Zeitraum
              <input name="zeitraum" defaultValue={e.zeitraum} placeholder="z. B. 04/2022 – heute" />
            </label>
            <label>
              Bezeichnung
              <input name="titel" defaultValue={e.titel} placeholder="z. B. Sachbearbeiterin" />
            </label>
            <label>
              Firma, Schule oder Einrichtung
              <input name="organisation" defaultValue={e.organisation} />
            </label>
            <label>
              Ort
              <input name="ort" defaultValue={e.ort} />
            </label>
          </div>
          <label>
            Zusatz hinter Firma und Ort (freiwillig)
            <input name="zusatz" defaultValue={e.zusatz} placeholder="z. B. Bachelor of Arts (B.A.)" />
          </label>

          <PunkteFeld punkte={e.punkte} hoechstzahl={MAX_PUNKTE} />

          <label>
            Ein Satz dazu (freiwillig)
            <textarea name="notiz" rows={2} defaultValue={e.notiz} />
          </label>
          <label className="kasten">
            <input type="checkbox" name="notizVorn" value="ja" defaultChecked={e.notizVorn} />
            <span>Den Satz über die Stichpunkte stellen statt darunter</span>
          </label>

          <div className="knopfreihe">
            <SpeichernKnopf>Eintrag speichern</SpeichernKnopf>
          </div>
        </form>

        <Bildplatz
          id=""
          verwendung="stationsLogo"
          stationId={`${abschnittId}/${e.id}`}
          beschriftung="Logo (freiwillig)"
          datei={e.logo || undefined}
          seitenverhaeltnis={22 / 9}
          mitZuschnitt={false}
        />

        <details className="loeschen">
          <summary>Eintrag löschen …</summary>
          <form action={eintragLoeschen}>
            <input type="hidden" name="abschnittId" value={abschnittId} />
            <input type="hidden" name="eintragId" value={e.id} />
            <button type="submit" className="gefahr">
              Endgültig löschen
            </button>
          </form>
        </details>
      </div>
    </details>
  );
}

function ListenZeilen({ abschnitt: a }: { abschnitt: LebenslaufAbschnitt }) {
  return (
    <>
      <form action={zeilenSichern}>
        <input type="hidden" name="abschnittId" value={a.id} />
        <p className="hinweis">
          Links die Beschriftung, rechts der Inhalt. Eine geleerte Zeile wird
          beim Speichern entfernt.
        </p>
        {a.zeilen.map((z) => (
          <div className="listenzeile" key={z.id}>
            <input type="hidden" name="zeileId" value={z.id} />
            <input name="beschriftung" defaultValue={z.beschriftung} placeholder="z. B. Sprachen" aria-label="Beschriftung" />
            <input name="wert" defaultValue={z.wert} placeholder="z. B. Deutsch (Muttersprache) · Englisch (gut)" aria-label="Inhalt" />
          </div>
        ))}
        <div className="knopfreihe">
          <SpeichernKnopf>Liste speichern</SpeichernKnopf>
        </div>
      </form>

      <div className="listen-knoepfe">
        <form action={zeileAnlegen}>
          <input type="hidden" name="abschnittId" value={a.id} />
          <button type="submit" className="zweitrangig">
            + Zeile hinzufügen
          </button>
        </form>
        {a.zeilen.length > 1 ? (
          <details>
            <summary className="hinweis">Reihenfolge ändern …</summary>
            {a.zeilen.map((z, i) => (
              <div className="sortierzeile" key={z.id}>
                <Pfeile
                  aktion={zeileVerschieben}
                  felder={{ abschnittId: a.id, zeileId: z.id }}
                  erster={i === 0}
                  letzter={i === a.zeilen.length - 1}
                />
                <span>{z.beschriftung || "(ohne Beschriftung)"}</span>
              </div>
            ))}
          </details>
        ) : null}
      </div>
    </>
  );
}
