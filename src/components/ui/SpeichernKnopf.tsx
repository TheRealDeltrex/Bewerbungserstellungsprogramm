"use client";

// Ein Speichern-Knopf, der zeigt, was passiert: „Speichert …" während der
// Server arbeitet, danach kurz „✓ Gespeichert". Ohne diese Rückmeldung weiß
// niemand, ob der Klick gewirkt hat — und drückt im Zweifel dreimal.
//
// Muss innerhalb des <form> stehen: `useFormStatus` liest den Zustand des
// umgebenden Formulars.

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

export function SpeichernKnopf({
  children = "Speichern",
  className,
}: {
  children?: React.ReactNode;
  className?: string;
}) {
  const { pending } = useFormStatus();
  const [fertig, setFertig] = useState(false);
  const warAktiv = useRef(false);

  useEffect(() => {
    if (pending) {
      warAktiv.current = true;
      setFertig(false);
      return;
    }
    if (!warAktiv.current) return;
    warAktiv.current = false;
    setFertig(true);
    const zeit = setTimeout(() => setFertig(false), 2500);
    return () => clearTimeout(zeit);
  }, [pending]);

  return (
    <button type="submit" className={className} disabled={pending} aria-live="polite">
      {pending ? "Speichert …" : fertig ? "✓ Gespeichert" : children}
    </button>
  );
}
