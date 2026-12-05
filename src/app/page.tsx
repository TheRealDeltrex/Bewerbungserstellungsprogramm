// Übersicht: jede Bewerbung bleibt gespeichert und wieder aufrufbar.
// Das PDF ist Export, nicht Speicherort.

import Link from "next/link";
import { speicher } from "@/data/speicher";
import { neueBewerbung, bewerbungKopieren } from "@/app/aktionen";

export const dynamic = "force-dynamic";

export default async function Start() {
  const bewerbungen = await speicher.bewerbungen();

  return (
    <main className="werkbank">
      <h1>Bewerbungserstellungsprogramm</h1>

      <div className="start-knoepfe">
        <form action={neueBewerbung}>
          <button type="submit">Neue Bewerbung</button>
        </form>
        <Link className="knopf zweitrangig" href="/profil">
          Mein Profil und Lebenslauf
        </Link>
      </div>

      {bewerbungen.length === 0 ? (
        <p>Noch keine Bewerbung angelegt.</p>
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
