// Ein Bild in festem Rahmen mit gespeichertem Ausschnitt.
//
// Der Rahmen schneidet, das Bild darin wird verschoben und vergrößert. Beides
// sind reine Darstellungsangaben — die Datei in der Bildbibliothek bleibt, wie
// sie hochgeladen wurde.
//
// `transform` ist hier unbedenklich: die Regel „nie über `position` oder
// `order`" schützt die Lesereihenfolge des Textes, und ein Bild trägt keinen
// Text.

import { zuschnittStil, type Zuschnitt } from "@/domain/bewerbung";
import { bildPfad } from "@/components/bildpfad";

export function Bild({
  datei,
  alt,
  ausschnitt,
  klasse,
}: {
  datei: string;
  alt: string;
  ausschnitt?: Partial<Zuschnitt>;
  klasse: string;
}) {
  return (
    <div className={klasse}>
      <img alt={alt} src={bildPfad(datei)} style={zuschnittStil(ausschnitt)} />
    </div>
  );
}
