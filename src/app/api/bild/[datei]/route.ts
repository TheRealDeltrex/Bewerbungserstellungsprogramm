// Liefert Bilder aus der Bildbibliothek (`data/images`).
//
// Bewusst eine Route statt `public/`: Anwendungsdaten liegen unter `data/`, und
// der Speicherort soll hinter einer Schnittstelle austauschbar bleiben.

import { readFile } from "node:fs/promises";
import path from "node:path";

const ORDNER = path.join(process.cwd(), "data", "images");

const TYPEN: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

export async function GET(
  _anfrage: Request,
  { params }: { params: Promise<{ datei: string }> },
) {
  const { datei } = await params;

  // Nur Dateinamen, keine Pfade — sonst wäre die Route ein Fenster ins
  // Dateisystem.
  if (datei.includes("/") || datei.includes("\\") || datei.includes("..")) {
    return new Response("Ungültiger Name", { status: 400 });
  }

  const typ = TYPEN[path.extname(datei).toLowerCase()];
  if (!typ) return new Response("Kein Bildformat", { status: 415 });

  try {
    const inhalt = await readFile(path.join(ORDNER, datei));
    return new Response(new Uint8Array(inhalt), {
      headers: { "Content-Type": typ, "Cache-Control": "no-store" },
    });
  } catch {
    return new Response("Nicht gefunden", { status: 404 });
  }
}
