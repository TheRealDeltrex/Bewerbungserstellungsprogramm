"use client";

// Ein Bildplatz der Mappe: Datei von der Festplatte wählen, Ausschnitt setzen,
// wieder entfernen.
//
// Keine Auswahlliste. Der Nutzer sucht die Datei dort, wo sie liegt; das Tool
// kopiert sie beim Übernehmen nach `data/images`, damit eine einmal verschickte
// Mappe reproduzierbar bleibt — ein Pfad auf die Festplatte zeigt eines Tages
// ins Leere.
//
// Jeder Platz speichert für sich, unabhängig vom großen Formular: die Datei ist
// sofort im Dokument, ohne dass man erst unten „Speichern" drücken muss.

import { useEffect, useRef, useState } from "react";
import {
  ZUSCHNITT_STANDARD,
  zuschnittStil,
  type Zuschnitt as Ausschnitt,
} from "@/domain/bewerbung";
import { bildHochladen, bildEntfernen, zuschnittSichern } from "@/app/aktionen";

export function Bildplatz({
  id,
  verwendung,
  stationId,
  beschriftung,
  datei,
  ausschnitt,
  seitenverhaeltnis,
  rund = false,
  mitZuschnitt = true,
}: {
  id: string;
  verwendung:
    | "logo"
    | "fotoDeckblatt"
    | "fotoAbschluss"
    | "unterschrift"
    | "stationsLogo";
  /** Nur bei `stationsLogo`: welche Station des Werdegangs gemeint ist. */
  stationId?: string;
  beschriftung: string;
  datei?: string;
  ausschnitt?: Ausschnitt;
  /** Breite geteilt durch Höhe, wie im Dokument. */
  seitenverhaeltnis: number;
  rund?: boolean;
  /** Das Logo wird nicht zugeschnitten, es sitzt unverändert im Kopfband. */
  mitZuschnitt?: boolean;
}) {
  const [z, setZ] = useState<Ausschnitt>(ausschnitt ?? ZUSCHNITT_STANDARD);
  const [zieht, setZieht] = useState(false);
  const [geaendert, setGeaendert] = useState(false);
  const [laedt, setLaedt] = useState(false);
  // Ist das neue Bild da, ist das Hochladen fertig.
  useEffect(() => setLaedt(false), [datei]);
  const dateiFormular = useRef<HTMLFormElement>(null);

  function verschiebe(event: React.PointerEvent<HTMLDivElement>) {
    if (!zieht) return;
    const rahmen = event.currentTarget.getBoundingClientRect();
    // Ziehen nach rechts zeigt mehr von links: die Blickrichtung ist umgekehrt
    // zur Bewegung, sonst fühlt es sich falsch an.
    setZ((alt) => ({
      ...alt,
      x: grenze(alt.x - (event.movementX / rahmen.width) * 100),
      y: grenze(alt.y - (event.movementY / rahmen.height) * 100),
    }));
    setGeaendert(true);
  }

  return (
    <div className="bildplatz">
      <span className="bildplatz-titel">{beschriftung}</span>

      {datei ? (
        <div
          className={`zuschnitt-rahmen${rund ? " rund" : ""}${mitZuschnitt ? "" : " starr"}`}
          style={{ aspectRatio: String(seitenverhaeltnis) }}
          onPointerDown={(e) => {
            if (!mitZuschnitt) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setZieht(true);
          }}
          onPointerUp={() => setZieht(false)}
          onPointerCancel={() => setZieht(false)}
          onPointerMove={verschiebe}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            alt=""
            draggable={false}
            src={`/api/bild/${encodeURIComponent(datei)}`}
            style={mitZuschnitt ? zuschnittStil(z) : { objectFit: "contain" }}
          />
        </div>
      ) : (
        <p className="hinweis">Noch kein Bild gewählt — das Feld bleibt im Dokument dann leer.</p>
      )}

      {/* Datei von der Festplatte. Wird beim Auswählen sofort übernommen —
          ein zusätzlicher Knopf wäre nur ein Schritt, den man vergisst. */}
      <form action={bildHochladen} ref={dateiFormular} className="bildplatz-datei">
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="verwendung" value={verwendung} />
        {stationId ? (
          <input type="hidden" name="stationId" value={stationId} />
        ) : null}
        {/* Das Dateifeld selbst ist versteckt: seine Beschriftung kommt vom
            Browser und steht je nach System auf Englisch („Choose File"). */}
        <label className="dateiknopf">
          <input
            type="file"
            name="datei"
            accept="image/png,image/jpeg,image/webp"
            onChange={() => {
              setLaedt(true);
              dateiFormular.current?.requestSubmit();
            }}
          />
          <span>{laedt ? "Wird übernommen …" : datei ? "Anderes Bild wählen …" : "Bild auswählen …"}</span>
        </label>
        <span className="hinweis"> PNG, JPG oder WebP</span>
      </form>

      {datei ? (
        <div className="bildplatz-knoepfe">
          {mitZuschnitt ? (
            <form action={zuschnittSichern}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="verwendung" value={verwendung} />
              <input type="hidden" name="x" value={z.x} />
              <input type="hidden" name="y" value={z.y} />
              <input type="hidden" name="zoom" value={z.zoom} />

              <label className="zuschnitt-regler">
                Vergrößerung {z.zoom.toFixed(2)}×
                <input
                  type="range"
                  min={1}
                  max={4}
                  step={0.05}
                  value={z.zoom}
                  onChange={(e) => {
                    setZ({ ...z, zoom: Number(e.target.value) });
                    setGeaendert(true);
                  }}
                />
              </label>

              <button type="submit" disabled={!geaendert}>
                {geaendert ? "Ausschnitt übernehmen" : "Ausschnitt gespeichert"}
              </button>
              <button
                type="button"
                className="zuruecksetzen"
                onClick={() => {
                  setZ(ZUSCHNITT_STANDARD);
                  setGeaendert(true);
                }}
              >
                zurücksetzen
              </button>
            </form>
          ) : null}

          <form action={bildEntfernen}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="verwendung" value={verwendung} />
            {stationId ? (
              <input type="hidden" name="stationId" value={stationId} />
            ) : null}
            <button type="submit" className="zuruecksetzen">
              Bild entfernen
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function grenze(wert: number): number {
  return Math.min(100, Math.max(0, wert));
}
