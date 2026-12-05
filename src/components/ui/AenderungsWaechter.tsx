"use client";

// Merkt sich, ob in einem Formular etwas getippt, aber noch nicht gespeichert
// wurde. Solange das so ist:
//   - trägt das Formular die Klasse `ungespeichert` (gelber Rand, Hinweis),
//   - fragt der Browser nach, bevor man die Seite verlässt.
//
// Ein Formular gilt als gespeichert, sobald es abgeschickt wird.
// Formulare mit `data-ohne-waechter` werden nicht beobachtet.

import { useEffect } from "react";

export function AenderungsWaechter() {
  useEffect(() => {
    const offen = new Set<HTMLFormElement>();

    const markiere = (event: Event) => {
      const formular = (event.target as HTMLElement | null)?.closest("form");
      if (!formular || formular.hasAttribute("data-ohne-waechter")) return;
      // Dateiwahl speichert sofort selbst.
      if ((event.target as HTMLInputElement).type === "file") return;
      offen.add(formular);
      formular.classList.add("ungespeichert");
    };
    const abgeschickt = (event: Event) => {
      const formular = event.target as HTMLFormElement;
      offen.delete(formular);
      formular.classList.remove("ungespeichert");
    };
    const warne = (event: BeforeUnloadEvent) => {
      // Formulare, die inzwischen aus der Seite verschwunden sind, zählen nicht.
      for (const f of offen) if (!f.isConnected) offen.delete(f);
      if (offen.size === 0) return;
      event.preventDefault();
    };

    document.addEventListener("input", markiere);
    document.addEventListener("change", markiere);
    document.addEventListener("submit", abgeschickt, true);
    window.addEventListener("beforeunload", warne);
    return () => {
      document.removeEventListener("input", markiere);
      document.removeEventListener("change", markiere);
      document.removeEventListener("submit", abgeschickt, true);
      window.removeEventListener("beforeunload", warne);
    };
  }, []);

  return null;
}
