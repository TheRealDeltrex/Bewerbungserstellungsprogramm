// Farben: nur so viel, wie die Dokumente brauchen.

/** #abc, #aabbcc oder aabbcc → #aabbcc. Alles andere: undefined. */
export function farbcode(eingabe: string | undefined): string | undefined {
  if (!eingabe) return undefined;
  const roh = eingabe.trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(roh)) {
    return `#${roh[0]}${roh[0]}${roh[1]}${roh[1]}${roh[2]}${roh[2]}`;
  }
  if (/^[0-9a-f]{6}$/.test(roh)) return `#${roh}`;
  return undefined;
}

/**
 * Schriftfarbe, die auf dem gegebenen Untergrund lesbar ist.
 *
 * Damit braucht die Fußzeile kein eigenes Farbfeld: wer ein helles Band wählt,
 * bekommt dunkle Schrift statt einer unsichtbaren weißen Zeile. Gerechnet nach
 * der relativen Helligkeit aus WCAG.
 */
export function lesbareSchrift(hintergrund: string): string {
  const farbe = farbcode(hintergrund) ?? "#000000";
  const anteil = (start: number) => {
    const wert = parseInt(farbe.slice(start, start + 2), 16) / 255;
    return wert <= 0.03928 ? wert / 12.92 : ((wert + 0.055) / 1.055) ** 2.4;
  };
  const helligkeit =
    0.2126 * anteil(1) + 0.7152 * anteil(3) + 0.0722 * anteil(5);
  return helligkeit > 0.42 ? "#1a1a1a" : "#ffffff";
}
