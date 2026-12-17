// Übersicht: jede Bewerbung bleibt gespeichert und wieder aufrufbar.
// Das PDF ist Export, nicht Speicherort.

import Link from "next/link";
import { speicher } from "@/data/speicher";
import { neueBewerbung, bewerbungKopieren } from "@/app/aktionen";
import { vollerName, type Profil } from "@/domain/profile";

export const dynamic = "force-dynamic";

export default async function Start() {
  const bewerbungen = await speicher.bewerbungen();
  const profil = await speicher.profil("standard");
  const beispiel = istBeispielprofil(profil);

  // Drei Schritte, in denen man vom ersten Start zur fertigen Mappe kommt.
  // Erledigte Schritte werden abgehakt, damit man sieht, wo man steht.
  const schritte = [
    {
      erledigt: !beispiel,
      titel: "Profil ausfüllen",
      text: "Name, Anschrift, Kontakt und Ihr Lebenslauf. Das machen Sie einmal, es gilt dann für jede Bewerbung.",
      ziel: <Link className="knopf" href="/profil">Profil öffnen</Link>,
    },
    {
      erledigt: bewerbungen.length > 0,
      titel: "Bewerbung anlegen",
      text: "Firma und Stelle eintragen, Anschreiben schreiben, bei Bedarf Foto und Logo hochladen.",
      ziel: (
        <form action={neueBewerbung}>
          <button type="submit">Neue Bewerbung</button>
        </form>
      ),
    },
    {
      erledigt: false,
      titel: "Mappe als PDF",
      text: "In der Bewerbung oben rechts auf „Mappe als PDF“. Die Datei ist für Bewerbermanagement-Systeme lesbar und nicht geschützt.",
      ziel: null,
    },
  ];

  return (
    <main className="werkbank">
      <h1>Bewerbungserstellungsprogramm</h1>
      <p>Erstellt Ihre Bewerbungsmappe als PDF. Alle Daten bleiben auf diesem Rechner.</p>

      {beispiel ? (
        <div className="hinweisbox">
          <strong>Ihr Profil enthält noch die Beispielperson „{vollerName(profil)}“.</strong>{" "}
          Tragen Sie zuerst Ihre eigenen Angaben ein, sonst steht der Beispielname in Ihren
          Dokumenten. <Link href="/profil">Jetzt Profil ausfüllen →</Link>
        </div>
      ) : null}

      <ol className="schritte">
        {schritte.map((schritt, i) => (
          <li key={i} className={schritt.erledigt ? "erledigt" : ""}>
            <span className="schritt-nummer">{schritt.erledigt ? "✓" : i + 1}</span>
            <div>
              <strong>{schritt.titel}</strong>
              <p>{schritt.text}</p>
              {schritt.ziel}
            </div>
          </li>
        ))}
      </ol>

      <h2>Ihre Bewerbungen</h2>
      {bewerbungen.length > 0 && (
        <p>„Kopieren“ übernimmt alle Inhalte. Mit „Gestaltung übernehmen“ starten Sie
          mit derselben Gestaltung und Ihren persönlichen Bildern. Firma, Stellenangaben,
          Firmenlogo, individueller Brieftext und Projektauswahl werden zurückgesetzt.</p>
      )}
      {bewerbungen.length === 0 ? (
        <p>Noch keine Bewerbung angelegt. Mit „Neue Bewerbung“ oben geht es los.</p>
      ) : (
        <table className="liste">
          <thead>
            <tr>
              <th>Firma</th>
              <th>Position</th>
              <th>Datum</th>
              <th>Zuletzt geändert</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {bewerbungen.map((b) => (
              <tr key={b.id}>
                <td>{b.firma || <em>ohne Firma</em>}</td>
                <td>{b.position || <em>ohne Position</em>}</td>
                <td>{b.datum}</td>
                <td>{b.geaendertAm.slice(0, 16).replace("T", " ")}</td>
                <td className="liste-aktionen">
                  <Link href={`/bewerbung/${b.id}`}>Bearbeiten</Link>
                  <Link href={`/mappe/${b.id}`}>Vorschau</Link>
                  {/* Kopieren ist der Normalfall für die nächste Bewerbung:
                      Farben, Schrift, Bilder und Anschreiben stehen schon. */}
                  <form action={bewerbungKopieren}>
                    <input type="hidden" name="id" value={b.id} />
                    <button type="submit" className="alsverweis">
                      Kopieren
                    </button>
                    <button type="submit" name="modus" value="gestaltung" className="alsverweis"
                      title="Neue Bewerbung mit denselben Farben, Schriften, persönlichen Bildern und Layoutoptionen. Ohne Firmenlogo, Stellenangaben, Brieftext und Projektauswahl.">
                      Gestaltung übernehmen
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

/**
 * Steht noch die erfundene Person aus dem Beispielprofil drin? Erkannt an der
 * Beispiel-Adresse — die ändert jeder, der seine eigenen Daten einträgt.
 */
function istBeispielprofil(profil: Profil): boolean {
  return profil.person.email.trim().toLowerCase() === "alex.beispiel@example.com";
}
