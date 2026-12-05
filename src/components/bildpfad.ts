// Bilder liegen in der Bildbibliothek unter `data/images` und werden über eine
// eigene Route ausgeliefert — nicht über `public/`. Anwendungsdaten gehören
// nach `data/`, und der Speicherort soll austauschbar bleiben.

export function bildPfad(datei: string): string {
  return `/api/bild/${encodeURIComponent(datei)}`;
}

/**
 * Der reine Dateiname eines Bildes. Ältere Profile können Logopfade mit
 * Ordner tragen („Logos/firma.png"); in `data/images` liegt die Datei ohne
 * Ordner.
 */
export function bildDatei(pfad: string): string {
  return pfad.split(/[\\/]/).pop() ?? pfad;
}
