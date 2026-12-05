"use client";

// Die Tätigkeitsschwerpunkte einer Station — eine Zeile je Punkt.
//
// Ein Textfeld statt zehn Einzelfeldern: Punkte werden umsortiert, zusammen-
// gestrichen und neu getippt, und das geht in einem Textfeld schneller als über
// zehn Kästchen mit Pfeiltasten. Die Höchstzahl wird beim Tippen angezeigt und
// beim Speichern durchgesetzt.

import { useState } from "react";
import { punkteSichern } from "@/app/aktionen";

export function Unterpunkte({
  id,
  stationId,
  beschriftung,
  punkte,
  hoechstzahl,
}: {
  id: string;
  stationId: string;
  beschriftung: string;
  punkte: string[];
  hoechstzahl: number;
}) {
  const [text, setText] = useState(punkte.join("\n"));

  const zeilen = text.split("\n").filter((z) => z.trim().length > 0);
  const zuviel = zeilen.length > hoechstzahl;

  return (
    <form action={punkteSichern} className="unterpunkte">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="stationId" value={stationId} />

      <span className="unterpunkte-titel">{beschriftung}</span>
      <textarea
        name="punkte"
        rows={Math.min(Math.max(zeilen.length + 1, 3), hoechstzahl + 1)}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="unterpunkte-fuss">
        <span className={zuviel ? "warnung" : "hinweis"}>
          {zeilen.length} von {hoechstzahl} Punkten
          {zuviel ? " — die überzähligen werden nicht übernommen" : ""}
        </span>
        <button type="submit">Punkte übernehmen</button>
      </div>
    </form>
  );
}
