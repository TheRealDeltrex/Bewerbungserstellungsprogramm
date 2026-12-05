"use client";

// Ein Farbwert, auf zwei Wegen einzugeben: Farbwähler oder Hex-Code zum
// Hineinkopieren. Beide Felder halten sich gegenseitig auf Stand; gespeichert
// wird der Hex-Code.
//
// Der Farbwähler allein reicht nicht: Firmenfarben kommen als Hex-Code aus dem
// Impressum oder dem Styleguide, und die trifft man mit der Maus nie genau.

import { useState } from "react";

export function Farbfeld({
  name,
  beschriftung,
  wert,
}: {
  name: string;
  beschriftung: string;
  wert: string;
}) {
  const [farbe, setFarbe] = useState(wert);
  const [eingabe, setEingabe] = useState(wert);

  function uebernimm(roh: string) {
    setEingabe(roh);
    const sauber = normiere(roh);
    if (sauber) setFarbe(sauber);
  }

  return (
    <div className="farbfeld">
      <span className="farbfeld-titel">{beschriftung}</span>
      <div className="farbfeld-zeile">
        <input
          type="color"
          aria-label={`${beschriftung} wählen`}
          value={farbe}
          onChange={(e) => {
            setFarbe(e.target.value);
            setEingabe(e.target.value);
          }}
        />
        <input
          type="text"
          aria-label={`${beschriftung} als Hex-Code`}
          className="farbfeld-code"
          value={eingabe}
          spellCheck={false}
          onChange={(e) => uebernimm(e.target.value)}
          onBlur={() => setEingabe(farbe)}
          placeholder="#1c4e80"
        />
        {/* Gespeichert wird immer der geprüfte Wert, nie die rohe Eingabe. */}
        <input type="hidden" name={name} value={farbe} />
      </div>
    </div>
  );
}

/** #abc, #aabbcc oder aabbcc → #aabbcc. Alles andere: nichts übernehmen. */
function normiere(roh: string): string | undefined {
  const kern = roh.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(kern)) {
    return `#${kern[0]}${kern[0]}${kern[1]}${kern[1]}${kern[2]}${kern[2]}`;
  }
  if (/^[0-9a-f]{6}$/.test(kern)) return `#${kern}`;
  return undefined;
}
