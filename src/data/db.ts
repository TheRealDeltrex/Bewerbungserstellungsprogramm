// SQLite über `node:sqlite` — im Node-Kern enthalten, kein zusätzliches Paket
// und nichts, was kompiliert werden muss.
//
// Die Datei liegt unter `data/`, wie alle Anwendungsdaten. Das Schema wird beim
// ersten Zugriff angelegt; Migrationen laufen über `schemaVersion`.

import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";

const ORDNER = path.join(process.cwd(), "data");
const DATEI = path.join(ORDNER, "bewerbungen.sqlite");

let verbindung: DatabaseSync | undefined;

export function db(): DatabaseSync {
  if (verbindung) return verbindung;

  mkdirSync(ORDNER, { recursive: true });
  const neu = new DatabaseSync(DATEI);
  neu.exec("PRAGMA journal_mode = WAL");
  neu.exec("PRAGMA foreign_keys = ON");
  migriere(neu);
  verbindung = neu;
  return neu;
}

function migriere(datenbank: DatabaseSync): void {
  const stand = datenbank.prepare("PRAGMA user_version").get() as {
    user_version: number;
  };

  if (stand.user_version < 1) {
    // Firma, Position, Datum, Sprache und Ansprechpartner sind eigene Spalten,
    // nicht in einen Textblock eingebettet: das Buchführungs-Seam muss sie
    // auswerten können, ohne Dokumente zu lesen.
    datenbank.exec(`
      CREATE TABLE bewerbung (
        id                     TEXT PRIMARY KEY,
        profile_id             TEXT NOT NULL,
        sprache                TEXT NOT NULL DEFAULT 'de',

        firma                  TEXT NOT NULL,
        position               TEXT NOT NULL,
        anrede                 TEXT,
        ansprechpartner        TEXT,
        datum                  TEXT NOT NULL,

        logo                   TEXT,
        foto_deckblatt         TEXT,
        foto_abschluss         TEXT,

        akzentfarbe            TEXT NOT NULL,
        abschluss_seitenfarbe  TEXT NOT NULL,
        abschluss_schriftfarbe TEXT NOT NULL,

        anschreiben            TEXT NOT NULL,  -- JSON: Absätze
        stationen              TEXT NOT NULL,  -- JSON: gewählte IDs in Reihenfolge
        ausbildung             TEXT NOT NULL,  -- JSON: gewählte IDs in Reihenfolge

        -- Seam: KI-Anbindung. Heute ein Freitextfeld ohne Auswertung, später die
        -- Eingabe für die Anschreiben-Erzeugung.
        stellenanzeige_text    TEXT,

        erstellt_am            TEXT NOT NULL,
        geaendert_am           TEXT NOT NULL
      )
    `);
    datenbank.exec("PRAGMA user_version = 1");
  }

  if (stand.user_version < 2) {
    // Zuschnitt je Bild als JSON: Bildmitte in Prozent und Vergrößerung.
    // Nicht ins Bild gebrannt — das Original bleibt unangetastet.
    datenbank.exec("ALTER TABLE bewerbung ADD COLUMN zuschnitt_deckblatt TEXT");
    datenbank.exec("ALTER TABLE bewerbung ADD COLUMN zuschnitt_abschluss TEXT");
    datenbank.exec("PRAGMA user_version = 2");
  }

  if (stand.user_version < 3) {
    // Textschrift je Bewerbung. Bestand bekommt den bisherigen Standard, damit
    // eine gespeicherte Mappe nach dem Update nicht anders aussieht.
    datenbank.exec(
      "ALTER TABLE bewerbung ADD COLUMN schrift TEXT NOT NULL DEFAULT 'source-sans-3'",
    );
    datenbank.exec("PRAGMA user_version = 3");
  }

  if (stand.user_version < 4) {
    // Schreibschrift der Signatur auf der Abschlussseite.
    datenbank.exec(
      "ALTER TABLE bewerbung ADD COLUMN signatur_schrift TEXT NOT NULL DEFAULT 'mr-dafoe'",
    );
    datenbank.exec("PRAGMA user_version = 4");
  }

  if (stand.user_version < 5) {
    // Freie Zeile über der Jobbezeichnung und die Farben der beiden Bänder.
    // Die Vorgabewerte sind die gemessenen Werte der Referenzmappe, damit
    // bestehende Bewerbungen unverändert aussehen.
    datenbank.exec(
      "ALTER TABLE bewerbung ADD COLUMN deckblatt_zeile TEXT NOT NULL DEFAULT 'Ihr neuer'",
    );
    datenbank.exec(
      "ALTER TABLE bewerbung ADD COLUMN kopfzeilen_farbe TEXT NOT NULL DEFAULT '#e9e9ea'",
    );
    datenbank.exec(
      "ALTER TABLE bewerbung ADD COLUMN fusszeilen_farbe TEXT NOT NULL DEFAULT '#3c3c3b'",
    );
    datenbank.exec("PRAGMA user_version = 5");
  }

  if (stand.user_version < 6) {
    // Name für die Dokumente. Leer bedeutet: Name aus dem Profil — so bleiben
    // bestehende Bewerbungen unverändert.
    datenbank.exec("ALTER TABLE bewerbung ADD COLUMN name TEXT NOT NULL DEFAULT ''");
    datenbank.exec(
      "ALTER TABLE bewerbung ADD COLUMN name_fett INTEGER NOT NULL DEFAULT 0",
    );
    datenbank.exec("PRAGMA user_version = 6");
  }

  if (stand.user_version < 7) {
    // Schlussformel und Unterschrift des Anschreibens, Text der Abschlussseite.
    //
    // Alle Textspalten bleiben NULL-fähig: NULL heißt „nie angefasst, es gilt
    // der Wortlaut aus dem Profil", ein leerer Text heißt „soll leer sein".
    // Ohne diesen Unterschied ließe sich eine Zeile nie wieder wegnehmen.
    datenbank.exec("ALTER TABLE bewerbung ADD COLUMN anschreiben_betreff TEXT");
    datenbank.exec("ALTER TABLE bewerbung ADD COLUMN anschreiben_gruss TEXT");
    datenbank.exec("ALTER TABLE bewerbung ADD COLUMN abschluss_titel TEXT");
    datenbank.exec("ALTER TABLE bewerbung ADD COLUMN abschluss_absaetze TEXT");
    // Bild der Unterschrift im Anschreiben. Leer heißt: keine Unterschrift.
    datenbank.exec("ALTER TABLE bewerbung ADD COLUMN unterschrift TEXT");
    datenbank.exec("PRAGMA user_version = 7");
  }

  if (stand.user_version < 8) {
    // Die Ablage zur ausgeschriebenen Stelle. Eigene Spalten statt eines
    // Textklumpens: das Buchführungs-Seam muss Frist, Quelle und Kennung
    // übernehmen können, ohne Fließtext zu zerlegen. `stellenanzeige_text`
    // gibt es seit Version 1 und bleibt, wo es ist.
    for (const spalte of [
      "stellenanzeige_quelle",
      "stellenanzeige_url",
      "stellenanzeige_referenz",
      "stellenanzeige_arbeitsort",
      "stellenanzeige_frist",
      "stellenanzeige_verguetung",
      "stellenanzeige_arbeitszeit",
      "stellenanzeige_kontakt",
      "stellenanzeige_telefon",
      "stellenanzeige_email",
      "stellenanzeige_notizen",
    ]) {
      datenbank.exec(`ALTER TABLE bewerbung ADD COLUMN ${spalte} TEXT`);
    }
    datenbank.exec("PRAGMA user_version = 8");
  }

  if (stand.user_version < 9) {
    // Der Lebenslauf besteht aus frei anlegbaren Abschnitten. Eine Bewerbung
    // merkt sich nur noch, was sie davon ausblendet. Die alten Spalten
    // `stationen` und `ausbildung` bleiben stehen, werden aber nicht mehr
    // gelesen.
    datenbank.exec(
      "ALTER TABLE bewerbung ADD COLUMN ausgeblendet TEXT NOT NULL DEFAULT '[]'",
    );
    datenbank.exec("PRAGMA user_version = 9");
  }

  if (stand.user_version < 10) {
    datenbank.exec(`BEGIN;
      ALTER TABLE bewerbung ADD COLUMN layout TEXT NOT NULL DEFAULT '{}';
      PRAGMA user_version = 10;
      COMMIT;`);
  }
}
