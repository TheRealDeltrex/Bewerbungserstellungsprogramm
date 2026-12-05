"use client";

// Die Punkte eines Eintrags — eine Zeile je Punkt.
//
// Ein Textfeld statt vieler Einzelfelder: Punkte werden umsortiert, zusammen-
// gestrichen und neu getippt, und das geht in einem Textfeld schneller. Die
// Höchstzahl wird beim Tippen angezeigt und beim Speichern durchgesetzt.
// Das Feld gehört zum Formular des Eintrags und speichert nicht selbst.

import { useState } from "react";

export function PunkteFeld({
  punkte,
  hoechstzahl,
}: {
  punkte: string[];
  hoechstzahl: number;
}) {
  const [text, setText] = useState(punkte.join("\n"));

  const zeilen = text.split("\n").filter((z) => z.trim().length > 0);
  const zuviel = zeilen.length > hoechstzahl;

  return (
    <label>
      Stichpunkte — eine Zeile je Punkt
      <textarea
        name="punkte"
        rows={Math.min(Math.max(zeilen.length + 1, 3), hoechstzahl + 1)}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <span className={zuviel ? "warnung" : "hinweis"}>
        {zeilen.length} von höchstens {hoechstzahl} Punkten
        {zuviel ? " — die überzähligen werden nicht übernommen" : ""}
      </span>
    </label>
  );
}
