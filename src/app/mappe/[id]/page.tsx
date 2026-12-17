// Vorschau einer Bewerbung. Was hier steht, ist das Druckergebnis — die
// Werkbankzeile darüber verschwindet im Druck.
//
// `?abschnitte=lebenslauf` zeigt (und exportiert) nur einzelne Teile.

import { speicher } from "@/data/speicher";
import { Mappe, mappenTeile, ALLE_ABSCHNITTE, type Abschnitt } from "@/components/Mappe";

export const dynamic = "force-dynamic";

export default async function MappenSeite({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ abschnitte?: string }>;
}) {
  const { id } = await params;
  const { abschnitte: gewuenscht } = await searchParams;

  const bewerbung = await speicher.bewerbung(id);
  const profil = await speicher.profil(bewerbung.profileId);

  const abschnitte = gewuenscht
    ? (gewuenscht.split(",").filter((a) => ALLE_ABSCHNITTE.includes(a as Abschnitt)) as Abschnitt[])
    : mappenTeile(bewerbung);

  return (
    <>
      <div className="werkbank">
        <h1>
          {bewerbung.firma} — {bewerbung.position}
        </h1>
        <p>
          Vorschau der Mappe. Diese Zeile wird nicht gedruckt.{" "}
          <a href={`/bewerbung/${bewerbung.id}`}>Bearbeiten</a> ·{" "}
          <a href={`/api/export/${bewerbung.id}${gewuenscht ? "?abschnitte=" + abschnitte.join(",") : ""}`}>
            {gewuenscht ? "Auswahl" : "Mappe"} als PDF
          </a>{" "}
          ·{" "}
          {abschnitte.map(
            (teil) => (
              <span key={teil}>
                <a href={`/api/export/${bewerbung.id}?abschnitte=${teil}`}>{teil}</a>{" "}
              </span>
            ),
          )}
        </p>
      </div>

      <Mappe profil={profil} bewerbung={bewerbung} abschnitte={abschnitte} />
    </>
  );
}
